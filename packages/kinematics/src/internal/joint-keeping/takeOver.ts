import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsCoordinateTolerance } from "../../services/AutoMovieKinematicsCoordinateTolerance";
import { awayAt } from "../curve-writing/awayAt";
import { fadeCurve } from "../curve-writing/fadeCurve";
import { fadeSecond } from "../curve-writing/fadeSecond";
import { nextCurveKnot } from "../curve-writing/nextCurveKnot";
import { standCurve } from "../curve-writing/standCurve";
import { stagingFinding } from "../finding-placing/stagingFinding";
import type { ITimed } from "../leg-solving/ITimed";
import { coordinateLimits } from "./coordinateLimits";

/**
 * Let a base go on from where the way between two targets has led a freedom.
 *
 * What is left between both runs out over the ramp of the base, in value and in rate.
 * Without a ramp it runs out until the next bend of the base, because a played motion has no
 * jump. A joint with a limit of acceleration takes the time behind that bend which its limit asks
 * for. A difference above the tolerance is told only when a new base begins.
 *
 * @param pieces The curves of the body, with a break of the freedom at `second`.
 * @param ramp Seconds stated for a new base, or null when returning to the same base.
 */
export function takeOver(props: {
  readonly timed: Pick<ITimed, "passes" | "staging" | "demand">;
  readonly pieces: IAutoMovieResolvedPieces;
  readonly freedom: "root" | number;
  readonly second: number;
  readonly ramp: number | null;
}): IAutoMovieStagingResult<IAutoMovieResolvedPieces> {
  return takeOvers(props.timed, props.pieces, [props]);
}

/** Independent ways that leave their joints or the root of one body to the base. */
export function takeOvers(
  timed: Pick<ITimed, "passes" | "staging" | "demand">,
  pieces: IAutoMovieResolvedPieces,
  ways: readonly Pick<Parameters<typeof takeOver>[0], "freedom" | "second" | "ramp">[],
): IAutoMovieStagingResult<IAutoMovieResolvedPieces> {
  const { body, holder } = pieces;
  const groups = new Map<string, {
    readonly interval: IAutoMovieMotionInterval;
    place: IAutoMovieStagedCurve | null;
    attitude: IAutoMovieStagedCurve | null;
    readonly coordinates: (IAutoMovieStagedCurve | null)[];
  }>();
  const joints = new Set<number>();
  let root = false;
  for (const way of ways) {
    const { freedom, second } = way;
    const change = returnToBase(timed, pieces, way);
    if (change === null) continue;
    const { until, faded } = change;
    const key = `${second}/${until}`;
    let group = groups.get(key);
    if (group === undefined) {
      group = { interval: { start: second, end: until }, place: null, attitude: null, coordinates: pieces.coordinates.map(() => null) };
      groups.set(key, group);
    }
    if (freedom === "root") {
      root = true;
      group.place = faded[0]!;
      group.attitude = faded[1]!;
    } else {
      joints.add(freedom);
      group.coordinates[freedom] = faded[0]!;
    }
  }
  if (groups.size === 0) return { success: true, value: pieces };
  const folded = timed.passes.foldMotion({
    pieces: [{
      ...pieces,
      place: root ? pieces.place : null,
      attitude: root ? pieces.attitude : null,
      coordinates: pieces.coordinates.map((curve, index) => joints.has(index) ? curve : null),
    }],
    corrections: [...groups.values()].map((group) => ({
      ...group, body, holder, still: new Float64Array(pieces.still.length),
    })),
    demand: timed.demand ?? null,
    tolerance: timed.staging.staging.tolerance,
  });
  if (!folded.success) return folded;
  const { place, attitude, coordinates, still } = folded.value[0]!;
  return {
    success: true,
    value: {
      ...pieces,
      ...(root ? { place, attitude } : {}),
      ...(joints.size === 0 ? {} : {
        still, coordinates: pieces.coordinates.map((curve, index) => joints.has(index) ? coordinates[index]! : curve),
      }),
    },
  };
}

/** The difference left by one way, before any curve of the body is folded. */
function returnToBase(
  { passes, staging }: Pick<ITimed, "passes" | "staging">,
  pieces: IAutoMovieResolvedPieces,
  { freedom, second, ramp }: Pick<Parameters<typeof takeOver>[0], "freedom" | "second" | "ramp">,
): { until: number; faded: readonly IAutoMovieStagedCurve[] } | null {
  const { tolerance } = staging.staging;
  const { id, rig } = staging.bodies[pieces.body]!;
  const { start, end }: IAutoMovieMotionInterval = pieces.interval;
  if (second <= start || end <= second) return null;
  const curves: readonly (readonly [IAutoMovieStagedCurve, number])[] = (
    freedom === "root"
      ? ([
          [pieces.place, tolerance.distance],
          [pieces.attitude, AutoMovieGeometryMath.radians(tolerance.angle) / 2],
        ] as const)
      : ([[pieces.coordinates[freedom]!, AutoMovieKinematicsCoordinateTolerance.read({ rig, coordinate: freedom, tolerance })]] as const)
  ).flatMap(([curve, most]) => (curve === null ? [] : [[curve, most] as const]));

  const faded: IAutoMovieStagedCurve[] = [];
  let isTold: boolean = ramp !== 0;
  const until: number = ramp !== null && ramp > 0 ? Math.min(end, second + ramp) : untilOfReturn();
  for (const [curve, most] of curves) {
    const away: ReturnType<typeof awayAt> = awayAt(curve, curve, second);
    const apart: number = Math.max(...away.values.map(Math.abs));
    if (!isTold && apart > most) {
      isTold = true;
      passes.tell(
        stagingFinding({
          kind: "conflict",
          segments: ["bodies", pieces.body],
          value: Array.from(away.right),
          expected: `A base that begins at ${Array.from(away.left).join(", ")}, or one with a ramp`,
          reason: `${nameOf(id, rig, freedom)} has come to ${Array.from(away.left).join(", ")} at ${second} s, and what is stated from there on begins at ${Array.from(away.right).join(", ")}. The difference runs out until ${until} s.`,
          fix: "Begin the base at the value that is there, or state the seconds of its ramp.",
        }),
      );
    }
    faded.push(
      fadeCurve(curve.kind, away, second, until) ??
        standCurve(curve.kind, new Float64Array(curve.width), {
          start: second,
          end: until,
        }),
    );
  }
  if (faded.every(({ coefficients }) => coefficients.every((one) => one === 0))) return null;
  return { until, faded };

  /** The second at which a way back without a stated ramp ends. */
  function untilOfReturn(): number {
    let bend: number = end;
    for (const [curve] of curves) bend = Math.min(bend, nextCurveKnot(curve, second));
    const limit: number | undefined = freedom === "root" ? undefined : coordinateLimits(id, rig, freedom).acceleration?.limit.value;
    if (limit === undefined || curves.length === 0) return bend;
    const [curve]: readonly [IAutoMovieStagedCurve, number] = curves[0]!;
    const { values, rates } = awayAt(curve, curve, second);
    return fadeSecond(curve, second, { value: values[0]!, rate: rates[0]! }, limit, bend, end);
  }
}

function nameOf(
  id: string,
  rig: IAutoMovieResolvedStaging["bodies"][number]["rig"],
  freedom: "root" | number,
): string {
  if (freedom === "root") return `The root of ${id}`;
  const { of, axis } = rig.coordinates[freedom]!;
  return `${of}${axis === null ? "" : `.${axis}`} of ${id}`;
}
