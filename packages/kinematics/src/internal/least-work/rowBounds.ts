import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { AutoMovieKinematicsFrameVariation } from "../../services/AutoMovieKinematicsFrameVariation";
import type { IRowBound } from "./IRowBound";
import type { ISampled } from "./ISampled";
import type { ISampledRow } from "./ISampledRow";
import type { IStatementLook } from "./IStatementLook";
import { comparedFrames } from "./comparedFrames";
import { measureBound } from "./measureBound";
import { multiplyVariation } from "./multiplyVariation";
import { surfaceReach } from "./surfaceReach";
import { turnVectorRate } from "./turnVectorRate";
import { wantedVariation } from "./wantedVariation";

const NONE: IRowBound = {
  first: Infinity,
  second: Infinity,
  fourth: Infinity,
  asked: null,
};

/**
 * Bound how fast each number of a statement between two frames changes over an interval,
 * or say why that is not known.
 *
 * The three places change as the place of the second frame seen from the first. A rotation
 * vector of the angle `t` changes at most by `(t / 2) / sin(t / 2)` for each radian that is
 * turned. With all three of its numbers read at both ends its greatest angle is known, and
 * below half a turn its second and fourth rate have a bound too. At half a turn the vector
 * goes on as its opposite. The miss of a held turn passes there without a jump, and that of
 * a range does not, so a range has no bound until the time is cut short enough to stay
 * below it.
 *
 * Of a frame that has to follow a place, the turn that is left is compared. It has the turns
 * of the frame and those of the place after each other, so the product rule bounds it.
 *
 * The height of a surface over another one is that of its lowest point, which passes from
 * corner to corner, so only its speed is bounded. A round surface slips by the speed of that
 * point along the plane, and the same bound holds for it. Over a ground only the points of the
 * other surface move, so they alone bound both.
 *
 * @param relations The relations that hold over the interval.
 */
export function rowBounds(
  props: AutoMovieKinematicsBaseChecking.IProps,
  { number, wanted, rolled }: IStatementLook,
  relations: readonly AutoMovieKinematicsFrameReading.IRelation[],
  [first, last]: readonly [ISampled, ISampled],
): readonly IRowBound[] | string {
  const { staging, pieces, tracks = [] } = props;
  const one: IAutoMovieResolvedStatement = staging.statements[number]!;
  const { statement } = one;
  const interval: IAutoMovieMotionInterval = {
    start: first.second,
    end: last.second,
  };
  const [a, b] = comparedFrames(one, wanted);
  const seen = AutoMovieKinematicsFrameVariation.bound({
    staging,
    pieces,
    tracks,
    frame: b,
    in: a,
    interval,
    relations,
  });
  if (!seen.success) return seen.errors[0]!.reason;
  if (statement.type === "goal" && statement.aim.type === "measure") {
    const bound: IRowBound | string = measureBound(props, number, seen.value, [
      first,
      last,
    ]);
    return typeof bound === "string" ? bound : [bound];
  }

  const { place } = seen.value;
  const follows: AutoMovieKinematicsFrameVariation.IVariation | string | null = wanted === null
    ? null
    : wantedVariation(props, relations, wanted, a, interval);
  if (typeof follows === "string") return follows;
  const axes: Float64Array =
    follows === null
      ? seen.value.axes
      : multiplyVariation(Float64Array.of(1, ...seen.value.axes), Float64Array.of(1, ...follows.axes)).slice(
          1,
        );
  const degree: number = AutoMovieGeometryMath.degrees(1);
  const shift: IRowBound = {
    first: place[0]!,
    second: place[1]!,
    fourth: place[3]! + (follows?.place[3] ?? 0),
    asked: follows === null
      ? null
      : { first: follows.place[0]!, second: follows.place[1]! },
  };

  const greatest: number =
    Math.max(turnOf(first), turnOf(last)) * AutoMovieGeometryMath.radians(1) +
      (axes[0]! *
      (interval.end -
      interval.start)) / 2;
  if (
    axes[0]! < Infinity &&
    greatest === Infinity &&
    first.rows.some((
    { part, least, most },
  ): boolean => isTurn(part) && (least !== 0 || most !== 0))
  )
    return "A turn that is held away from 0 or in a range beside an open one is not bounded over time yet.";
  // Beside an open turn the others are held at 0, and the vector that misses them least is never beyond half a turn.
  const half: number = greatest === Infinity
    ? Math.PI / 2
    : Math.max(greatest, Math.PI) / 2;
  const below: boolean = greatest < Math.PI;
  const turn: IRowBound = {
    first: half < Math.PI ? (half / AutoMovieGeometryMath.sin(half)) * axes[0]! * degree : Infinity,
    second: below ? turnVectorRate(axes, greatest, 2) * degree : Infinity,
    fourth: below ? turnVectorRate(axes, greatest, 4) * degree : Infinity,
    // What is left of a turn is asked to be 0, and what it follows is in its bounds already.
    asked: follows === null ? null : { first: 0, second: 0 },
  };

  let height: IRowBound | null = null;
  if (statement.type === "relation" && statement.meet === "surfaces") {
    const reaches: readonly (number | "ground" | null)[] = [
      surfaceReach(staging, a),
      surfaceReach(staging, b),
    ];
    if (reaches.includes(null))
      return "How far the surface of a site reaches is not known.";
    const other = AutoMovieKinematicsFrameVariation.bound({
      staging,
      pieces,
      tracks,
      frame: a,
      in: b,
      interval,
      relations,
    });
    if (!other.success) return other.errors[0]!.reason;
    const reach: number = Math.max(
      0,
      ...reaches.filter((one): one is number => typeof one === "number"),
    );
    height = {
      ...NONE,
      first: Math.max(
        reaches[1] === "ground" ? 0 : place[0]! + axes[0]! * reach,
        reaches[0] === "ground" ? 0 : other.value.place[0]! + other.value.axes[0]! * reach,
      ),
    };
  }
  return first.rows.map(({ part, least, most }: ISampledRow): IRowBound => {
    if (isTurn(part)) return least !== most && !below ? NONE : turn;
    return height !== null && (part === "y" || rolled !== null) ? height : shift;
  });
}

/** The whole turn in degrees, or infinity when one of its three numbers is not read. */
function turnOf({ rows }: ISampled): number {
  const turns: readonly number[] = rows.filter(({ part }): boolean => isTurn(part)).map(
    ({ value }): number => value,
  );
  return turns.length === 3 ? Math.hypot(...turns) : Infinity;
}

function isTurn(part: string | null): boolean {
  return part !== null && part.startsWith("turn");
}
