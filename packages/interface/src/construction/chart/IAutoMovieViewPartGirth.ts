import type { IAutoMovieViewPart } from "./IAutoMovieViewPart";

/**
 * Measured taut-tape girth along the part, in millimetres. The solver selects
 * a common shoulder for the requested numerical perimeter and adds the
 * authored quarter departures. The result may retain a reach endpoint and a
 * diagnostic.
 */
export interface IAutoMovieViewPartGirth {
  /** Select measured-girth fullness. */
  kind: "girth";

  /**
   * Taut-tape length outline in millimetres at the authored measurement
   * sites.
   */
  girth: IAutoMovieViewPart.IOutline;

  /**
   * Optional dimensionless quarter offsets added to the common solved
   * shoulder, in cyclic order. Omission uses four zeros. Supply departures
   * from authored observations or an explicit derivation.
   */
  departures?: IAutoMovieViewPart.IQuarters<IAutoMovieViewPart.IOutline>;
}
