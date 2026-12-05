import type { IHumanArmTrajectoryClustersCluster } from "../solver/IHumanArmTrajectoryClustersCluster";
import { prepareReachesHumanArmCluster } from "../kinematics/prepareReachesHumanArmCluster";

/**
 * Fixed body corners belong to the prepared waypoint. The moving arm's solids and every candidate certificate are still read live.
 */
export interface IReverseFrame {
  clusters: readonly IHumanArmTrajectoryClustersCluster[];
  /**
   * Whether a segment's sphere reaches each cluster, by the cluster.
   */
  reaches: readonly ReturnType<typeof prepareReachesHumanArmCluster>[];
  /**
   * How far each segment's shapes reach past its screening sphere
   * (`IFrame.bounds`, a sphere about its probes), metres, in the order of
   * `OWNERS`; zero where every shape lies inside. A reading's margin
   * (`excess`) reads a corner its sphere screens out that much nearer.
   */
  overhang: readonly number[];
}
