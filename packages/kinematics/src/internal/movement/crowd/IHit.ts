/**
 * A predicted collision: when, the contact normal toward the agent, and the
 * closing velocity.
 */
export interface IHit {
  /**
   * Seconds until it.
   */
  time: number;

  /**
   * The unit contact normal's x, pointing toward the agent.
   */
  nx: number;

  /**
   * Its z.
   */
  nz: number;

  /**
   * The agent's velocity relative to the other, x.
   */
  ux: number;

  /**
   * Its z.
   */
  uz: number;
}
