/**
 * A site on an entity: a prop's affordance, a contact site, or a performer's
 * body region (a touch site such as `face`, `chest` or `palmRight`).
 */
export interface IAutoMovieMotionFrameTargetSite {
  /** The variant. */
  type: "site";

  /** The entity's subject; the acting performer when absent. */
  entity?: string;

  /** The affordance id, contact id or touch site id. */
  site: string;

  /**
   * How far from the middle of an affordance that has a length (a handle, a
   * bar, a ledge), as a share of that length toward the site's +X; 0 when
   * absent.
   *
   * @minimum -0.5
   * @maximum 0.5
   */
  along?: number;
}
