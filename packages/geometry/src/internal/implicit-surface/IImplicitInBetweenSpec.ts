/** Angle domain and stopping budget of one adaptive in-between bake. */
export interface IImplicitInBetweenSpec {
  readonly from: number;
  readonly to: number;
  readonly tolerance: number;
  readonly limit: number;

  /**
   * Greatest speed of the displacement of any vertex, metres per unit of the angle.
   *
   * With it the error between the read angles is bounded, so the tolerance or `missed` holds at
   * every angle. Without it both hold at the read angles alone.
   *
   * @minimum 0
   */
  readonly speed?: number;
}
