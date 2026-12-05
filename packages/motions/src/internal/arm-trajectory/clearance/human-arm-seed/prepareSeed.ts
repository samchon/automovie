import { prepareReadHumanArmSeedPathAt } from "../../prepareReadHumanArmSeedPathAt";
import { readHumanArmSeedSpace } from "../../readHumanArmSeedSpace";
import { splitHumanArmCoordinates } from "../../kinematics/splitHumanArmCoordinates";

import type { IContext as IHumanArmTrajectoryModelContext } from "../../human-arm-trajectory-model/IContext";
import type { IHolds as IHumanArmSeedHolds } from "./IHolds";
import { preparePath } from "./preparePath";

/**
 * Build one seed through the fixed poses. Run the sampling planner once
 * for each reach, return or gap that contains free knots.
 * Parameter context: The context on the seed's knots.
 * Parameter fine: The context on the finer frame grid.
 * Returns: The reader of each arm's coordinates at every knot, at the hold
 * poses.
 */
export function prepareSeed(
  context: IHumanArmTrajectoryModelContext,
  fine: IHumanArmTrajectoryModelContext,
): (pinned: IHumanArmSeedHolds) => number[][][] {
  const times: readonly number[] = context.times;
  const path: ReturnType<typeof preparePath> = preparePath(
    readHumanArmSeedSpace(context),
    fine,
  );
  const last: number = context.n - 1;
  return (pinned: IHumanArmSeedHolds): number[][][] => {
    const knots: number[][][] = [context.rest];
    let previous: number = 0;
    for (let k: number = 1; k <= last; ++k) {
      const held: number[][] | undefined = pinned[k];
      if (held === undefined && k !== last) continue;
      const destination: number[][] = held ?? context.back;
      if (k - previous > 1) {
        // Search a return backwards from its fixed rest, as an approach to
        // the last hold. Search the other intervals in playback order.
        const back: boolean =
          k === last && held === undefined && previous > 0;
        const start: number = times[back ? k : previous]!;
        const end: number = times[back ? previous : k]!;
        const origin: number[][] = knots[previous]!;
        const route: number[][] = back
          ? path(destination, origin, start, end, true)
          : path(origin, destination, start, end, held !== undefined);
        const along: ReturnType<typeof prepareReadHumanArmSeedPathAt> =
          prepareReadHumanArmSeedPathAt(route);
        for (let j: number = previous + 1; j < k; ++j)
          knots[j] = splitHumanArmCoordinates(
            along((times[j]! - start) / (end - start)),
          );
      }
      knots[k] = destination;
      previous = k;
    }
    return context.rest.map((_: number[], a: number): number[][] =>
      knots.map((pose: number[][]): number[] => [...pose[a]!]),
    );
  };
}
