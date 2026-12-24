import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  AutoMovieStagingRank,
  IAutoMovieDirections,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IEdgeLift } from "./IEdgeLift";
import type { IMovement } from "./IMovement";
import type { IMoving } from "./IMoving";
import type { ITimed } from "./ITimed";
import { frameMotion } from "./frameMotion";
import { liftAt } from "./liftAt";

/** Rank of a distance that is kept, as the ranks of a staging have it. */
const CLEARANCE_RANK: AutoMovieStagingRank = 200;

/** Nothing is asked in any direction. */
const OPEN: AutoMovieResolvedNumbers<IAutoMovieDirections> = {
  x: { type: "open" }, y: { type: "open" }, z: { type: "open" }, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" },
};

/** A staging that asks for the height of some lifts at one second. */
interface IWished {
  readonly timed: ITimed;

  /** For each lift the number of the statement that asks for its height, or -1 where it adds nothing. */
  readonly statements: readonly number[];
}

/**
 * State the lifts that act at a second as goals of that second, in a staging of their own.
 *
 * The height counts like a distance that is kept, so no touch gives way to it. Below every wish
 * stands that the frame keeps its place sideways and its attitude. So it is lifted straight, and
 * leans only where its joints cannot lift it otherwise.
 *
 * @param movement The movement without the lifts, from which each height is counted.
 */
export function wishLifts(
  timed: ITimed,
  { pieces }: Pick<IMovement, "pieces">,
  lifts: readonly IEdgeLift[],
  second: number,
): IAutoMovieStagingResult<IWished> {
  const { passes, staging, schedule } = timed;
  const moment: number = schedule.seconds.length;
  const weakest: AutoMovieStagingRank = 1 + Math.max(CLEARANCE_RANK, ...staging.statements.map(({ rank }) => rank ?? 0));
  const wishes: IAutoMovieResolvedStatement[] = [];
  const numbers: number[] = [];
  const heights: readonly number[] = lifts.map((lift) => liftAt(lift, second));
  for (const [index, lift] of lifts.entries()) {
    const height: number = heights[index]!;
    if (height <= 0) {
      numbers.push(-1);
      continue;
    }
    const relation: IAutoMovieResolvedStatement = staging.statements[lift.statement]!;
    const placed: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
      timed, pieces, [relation.frames[0]!, relation.frames[lift.moving]!], second, second === schedule.seconds[1] ? "left" : "right",
    );
    if (!placed.success) return placed;
    const [{ at: { rotation } }, { at }] = placed.value as readonly [IMoving, IMoving];
    // The first frame goes away against its own normal.
    const way: number = lift.moving === 1 ? height : -height;
    const shift: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: way, z: 0 });
    const ask = (
      place: IAutoMovieRigidTransform,
      hold: AutoMovieResolvedNumbers<IAutoMovieDirections>,
      rank: AutoMovieStagingRank,
    ): IAutoMovieResolvedStatement => ({
      ...relation,
      statement: {
        type: "goal", id: relation.statement.id, location: relation.location,
        when: { type: "moment", at: { type: "instant", id: "" } },
        aim: { type: "frame", in: { type: "world" }, frame: { type: "world" }, hold },
      },
      from: moment, to: moment, cuts: new Int32Array(0),
      frames: [{ type: "fixed", body: -1, link: -1, site: -1, transform: place }, relation.frames[lift.moving]!],
      bodies: new Int32Array(0), sets: [], statements: new Int32Array(0), moments: Int32Array.of(moment), coordinates: [], rank,
    });
    numbers.push(staging.statements.length + wishes.length);
    wishes.push(
      ask({ position: at.position, rotation }, { ...OPEN, y: way > 0 ? { type: "bounded", least: way } : { type: "bounded", most: way } }, Math.max(CLEARANCE_RANK, relation.rank ?? 0)),
    );
    // Of two lifts of one link the higher one says where the link goes.
    const isLeading: boolean = lifts.every(
      (other, place) => place === index || !movesSame(lift, other) || heights[place]! < height || (heights[place] === height && index < place),
    );
    if (isLeading) wishes.push(ask({ position: AutoMovieGeometryVector3.add(at.position, shift), rotation: at.rotation }, {}, weakest));
  }

  const wished: IAutoMovieResolvedStaging = {
    ...staging,
    moments: [...staging.moments, { statement: null, side: "at", second, between: null, shift: 0 }],
    statements: [...staging.statements, ...wishes],
  };
  const reads: IAutoMovieStagingResult<IAutoMovieResolvedReads> = passes.findReads(`${staging.staging.id}/${second}/lift`, { staging: wished });
  if (!reads.success) return reads;
  return {
    success: true,
    value: {
      timed: { ...timed, staging: wished, reads: reads.value, schedule: { ...schedule, seconds: Float64Array.of(...schedule.seconds, second) } },
      statements: numbers,
    },
  };

  function movesSame(one: IEdgeLift, other: IEdgeLift): boolean {
    const [a, b]: readonly IAutoMovieResolvedFrame[] = [one, other].map(({ statement, moving }) => staging.statements[statement]!.frames[moving]!);
    return a?.type === "fixed" && b?.type === "fixed" && a.body === b.body && a.link === b.link;
  }
}
