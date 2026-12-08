import type { IEmbedded as IHumanArmTrajectoryOverlapEmbedded } from "../human-arm-trajectory-overlap/IEmbedded";
import type { IPair as IHumanArmTrajectoryPairsPair } from "../human-arm-trajectory-pairs/IPair";

/**
 * The record of `IPairsItemItem`'s site.
 */
export type IPairsItemItem = {
  deepest: IHumanArmTrajectoryPairsPair[];
  embedded: IHumanArmTrajectoryOverlapEmbedded[];
};
