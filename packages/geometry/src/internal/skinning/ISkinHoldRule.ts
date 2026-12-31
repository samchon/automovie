/**
 * How far a skin comes back to its bones where they disagree.
 *
 * Without any of it, every point that several bones move takes the mean of its excess over them.
 */
export interface ISkinHoldRule {
  /**
   * How often the exponent 1 of the mean over the bones is halved. Each halving lets a bone that
   * the point has not left hold the way back smaller. It also doubles the rounding of that way,
   * which without a halving is that of one sum over the bones.
   *
   * @type uint32
   * @default 0
   */
  readonly halvings?: number;

  /**
   * Share of the bones beside the strongest one up to which a point counts as that one's alone
   * and stays.
   *
   * @minimum 0
   * @exclusiveMaximum 1
   * @default 0
   */
  readonly alone?: number;

  /**
   * The same share from which a point takes its whole way back. Between both it takes a part
   * that rises evenly. Without it every point beyond `alone` takes the whole way.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly whole?: number;
}
