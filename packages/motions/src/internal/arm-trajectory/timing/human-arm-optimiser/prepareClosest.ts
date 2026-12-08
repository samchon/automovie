import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

import type { IHolds as IHumanArmSeedHolds } from "../../clearance/human-arm-seed/IHolds";
import type { IContext as IHumanArmTrajectoryModelContext } from "../../human-arm-trajectory-model/IContext";
import type { ISite as IHumanArmTrajectoryModelSite } from "../../human-arm-trajectory-model/ISite";
import { prepareInner as humanArmTrajectoryModelPrepareInner } from "../../human-arm-trajectory-model/prepareInner";
import { prepareRanged as humanArmTrajectoryModelPrepareRanged } from "../../human-arm-trajectory-model/prepareRanged";
import type { IClosestArm as IHumanArmOptimiserClosestArm } from "./IClosestArm";

/**
 * The waypoints nearest an iterate inside the coordinates' hard ranges
 * (`OptProb::getClosestFeasiblePoint`): each inner waypoint projected by
 * `HumanArmTrajectoryModel.prepareRanged`, the others kept.
 */
export function prepareClosest(
  c: IHumanArmTrajectoryModelContext,
  pinned?: IHumanArmSeedHolds,
): (x: readonly (readonly (readonly number[])[])[]) => number[][][] {
  const inner: ReturnType<typeof humanArmTrajectoryModelPrepareInner> =
    humanArmTrajectoryModelPrepareInner(c);
  const arms: readonly IHumanArmOptimiserClosestArm[] = c.setups.map(
    (
      _: IAutoMovieMotionHumanArmGeometry.ISetup,
      a: number,
    ): IHumanArmOptimiserClosestArm => ({
      ranged: humanArmTrajectoryModelPrepareRanged(c, a),
      held: c.sites[a]!.map(
        (
          site: IHumanArmTrajectoryModelSite | undefined,
          k: number,
        ): number[] | undefined =>
          site === undefined ? undefined : pinned?.[k]?.[a],
      ),
    }),
  );
  return (x: readonly (readonly (readonly number[])[])[]): number[][][] =>
    x.map((arm: readonly (readonly number[])[], a: number): number[][] => {
      const { ranged, held }: IHumanArmOptimiserClosestArm = arms[a]!;
      return arm.map((v: readonly number[], k: number): number[] => [
        ...(held[k] ?? (inner(k) ? ranged(v) : v)),
      ]);
    });
}
