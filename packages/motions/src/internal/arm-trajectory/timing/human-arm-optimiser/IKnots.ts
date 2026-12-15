import type { prepareHumanArmTrajectoryRateProjection } from "../../solver/prepareHumanArmTrajectoryRateProjection";
import type { prepareHumanArmKnotRates } from "../prepareHumanArmKnotRates";
import type { prepareHumanArmKnotSpan } from "../prepareHumanArmKnotSpan";
import type { prepareReadHumanArmKnots } from "../prepareReadHumanArmKnots";
import type { prepareReduceHumanArmKnots } from "../prepareReduceHumanArmKnots";
import type { prepareLimited } from "./prepareLimited";

/**
 * What a solve on knots reads of a frame grid finer than they are.
 */
export interface IKnots {
  /** A knot's time scale for weights, ranges and steps. */
  span: ReturnType<typeof prepareHumanArmKnotSpan>;

  /** Initial rates for a seed with no derivatives. */
  startRates: ReturnType<typeof prepareHumanArmKnotRates>;

  /** Fresh rates within the velocity limits. */
  limited: ReturnType<typeof prepareLimited>;

  /** Project the solver's own new rate arrays onto the physical ranges. */
  project: ReturnType<typeof prepareHumanArmTrajectoryRateProjection>;

  /**
   * Whether each grid instant is a knot's own.
   */
  contact: boolean[];

  /**
   * Each arm's coordinates at the grid's instants.
   */
  read: ReturnType<typeof prepareReadHumanArmKnots>;

  /**
   * A grid subproblem carried onto the knots' steps.
   */
  reduce: ReturnType<typeof prepareReduceHumanArmKnots>;
}
