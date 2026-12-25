/** A vertex that a pose can swing away from its bones. */
export interface IHeldVertex {
  /** The vertex. */
  readonly vertex: number;

  /**
   * Share of its way back that it takes: 1 for one that several bones move, falling to 0 for
   * one that a single bone moves.
   */
  readonly share: number;
}
