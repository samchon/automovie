import { prepareReadHumanArmKnots } from "../prepareReadHumanArmKnots";
import { prepareReduceHumanArmKnots } from "../prepareReduceHumanArmKnots";

/**
 * What a solve on knots reads of a frame grid finer than they are.
 */
export interface IKnots {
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
