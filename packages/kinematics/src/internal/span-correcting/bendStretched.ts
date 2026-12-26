import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedSpan,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsCoordinateTolerance } from "../../services/AutoMovieKinematicsCoordinateTolerance";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { countsOnSide } from "../schedule-setting/countsOnSide";
import { statementInterval } from "../schedule-setting/statementInterval";
import { nameSecond } from "../staging-opening/nameSecond";
import { solveSecond } from "../target-solving/solveSecond";
import type { ISolvedKnot } from "./ISolvedKnot";

/**
 * Give a stretched chain the rate at which it bends towards the solved second beside it.
 *
 * The ends of a stretched chain come nearer with the square of its bend, so no slope at that second
 * tells how fast it has to bend, and the solve of its rates lets the place go. The next solved second
 * tells it: the parabola through both values that has the rate of the other one there. Rates that a
 * row still holds stay as that row wants them.
 *
 * Each side of the second is asked by itself, because a chain that stood stretched starts to bend at once.
 * Where the parabola would first bend to the other side, or both seconds have the same stretched pose, it
 * has no rate there. A rate that moves no value by more than a joint may pass its range stays.
 *
 * @param knots All solved seconds of the span.
 */
export function bendStretched(
  timed: ITimed,
  { pieces, locks }: Pick<IMovement, "pieces" | "locks">,
  { unknowns }: Pick<IAutoMovieResolvedSpan, "unknowns">,
  knots: readonly ISolvedKnot[],
): IAutoMovieStagingResult<readonly ISolvedKnot[]> {
  const { reads, staging, schedule: { seconds } } = timed;
  const bent: ISolvedKnot[] = [];
  for (const [index, knot] of knots.entries()) {
    const right: IAutoMovieStagingResult<IAutoMovieResolvedPose | null> = rateToward(knot, knots[index + 1], "right");
    if (!right.success) return right;
    const left: IAutoMovieStagingResult<IAutoMovieResolvedPose | null> = rateToward(knot, knots[index - 1], "left");
    if (!left.success) return left;
    bent.push(right.value === null && left.value === null
      ? knot
      : { ...knot, pose: right.value ?? knot.pose, before: left.value ?? knot.before ?? knot.pose });
  }
  return { success: true, value: bent };

  /** The pose with the rates of one side, or `null` where they stay. */
  function rateToward(
    knot: ISolvedKnot,
    other: ISolvedKnot | undefined,
    side: AutoMovieCompilerSide,
  ): IAutoMovieStagingResult<IAutoMovieResolvedPose | null> {
    if (other === undefined || knot.yields === undefined) return { success: true, value: null };
    const { second } = knot;
    const [here, there]: readonly [IAutoMovieResolvedPose, IAutoMovieResolvedPose] = side === "right"
      ? [knot.pose, other.before ?? other.pose]
      : [knot.before ?? knot.pose, other.pose];
    const held = Array.from(knot.yields).filter((statement) => {
      const { start, end } = statementInterval(staging, seconds, statement);
      return countsOnSide(timed, statement, second, side) && start <= other.second && other.second <= end;
    }).flatMap((statement) => reads.statements[statement]!.may);
    let isBent: boolean = false;
    const near: IAutoMovieResolvedPose = {
      bodies: here.bodies.map((one): IAutoMovieResolvedPose.IBody => {
        const next: IAutoMovieResolvedPose.IBody | undefined = there.bodies.find(({ body }) => body === one.body);
        const open: Int32Array | undefined = unknowns.find(({ body }) => body === one.body)?.coordinates;
        if (one.rates === null || !next?.rates || open === undefined) return one;
        const rates: Float64Array = one.rates.slice();
        for (const coordinate of new Set(held.flatMap(({ body, coordinates }) => (body === one.body ? [...coordinates] : [])))) {
          const time: number = other.second - second;
          const mean: number = (next.values[coordinate]! - one.values[coordinate]!) / time;
          const parabola: number = 2 * mean - next.rates[coordinate]!;
          const rate: number = parabola * mean > 0 ? parabola : 0;
          if (!open.includes(coordinate)) continue;
          // A cubic that leaves with another rate is off by at most 4/27 of what that rate goes in its time.
          const { rig } = staging.bodies[one.body]!;
          const off: number = (4 / 27) * Math.abs((rate - rates[coordinate]!) * time);
          if (off <= AutoMovieKinematicsCoordinateTolerance.allowance({ rig, coordinate, tolerance: staging.staging.tolerance })) continue;
          rates[coordinate] = rate;
          isBent = true;
        }
        return { ...one, rates };
      }),
    };
    if (!isBent) return { success: true, value: null };
    const rated: IAutoMovieStagingResult<ISolvedKnot> = solveSecond(timed, {
      unit: `${staging.staging.id}/${nameSecond(timed, second)}/bend/${side}`,
      second, pieces, open: unknowns, near, stated: () => true, solved: knots, rated: side,
      ...(locks === undefined ? {} : { locks }),
    });
    return rated.success ? { success: true, value: rated.value.pose } : rated;
  }
}
