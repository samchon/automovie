import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { overwriteCurve } from "../curve-writing/overwriteCurve";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { playMovement } from "../leg-solving/playMovement";
import { valueOrBefore } from "../leg-solving/valueOrBefore";
import type { ITarget } from "../target-solving/ITarget";

/**
 * Start a step on the joint curves that set the pace of its paths.
 *
 * A target wholly on these curves has its pose already. Solving an independent
 * approach to it would replace the path by a step with a different speed law.
 * Other targets and the checks over each span still see the resulting motion.
 */
export function layWayJoints(
  timed: ITimed,
  start: IMovement,
  step: number,
  targets: readonly ITarget[],
): { readonly movement: IMovement; readonly targets: readonly ITarget[] } {
  const { ways, schedule, steps, passes } = timed;
  const stretches = steps[step]!.stretches;
  if (!ways.some(({ joints }) => joints?.length))
    return { movement: start, targets };
  const { seconds } = schedule;
  const covered: { body: number; coordinate: number; start: number; end: number }[] = [];
  const stated = start.stated.map((one): IAutoMovieResolvedPieces => {
    const { body } = one;
    let coordinates: (IAutoMovieStagedCurve | null)[] | undefined;
    // A correction at a change of holder carries forward. Lay the remaining paths
    // now so that the next step receives that correction on the same base.
    for (const { interval, joints } of ways) {
      if (!joints?.length || !stretches.some(
        (part) => part.body === body && seconds[part.from]! < interval.end,
      )) continue;
      for (const joint of joints) {
        if (joint.body !== body) continue;
        const { coordinate, curve } = joint;
        coordinates ??= [...one.coordinates];
        coordinates[coordinate] = overwriteCurve({
          kind: "scalar",
          curve,
          before: coordinates[coordinate]!,
          values: curve.coefficients.slice(0, 1),
          time: interval,
          life: one.interval,
        });
        covered.push({ body, coordinate, ...interval });
      }
    }
    return coordinates === undefined ? one : { ...one, coordinates };
  });
  if (!covered.length) return { movement: start, targets };
  const movement = valueOrBefore(
    passes,
    ["bodies", covered[0]!.body],
    playMovement(timed, { ...start, stated }),
    start,
  );
  if (movement === start) return { movement, targets };
  return {
    movement,
    targets: targets.filter(({ second, roots, open }) =>
      roots.length > 0 || open.some(({ body, coordinates }) =>
        coordinates.some((coordinate) => !covered.some((one) =>
          one.body === body && one.coordinate === coordinate && one.start <= second && second <= one.end,
        )),
      ),
    ),
  };
}
