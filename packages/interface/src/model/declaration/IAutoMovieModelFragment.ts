/**
 * Parts that leave together when a hit reaches the energy `outcome.fracture` of
 * the model's physics.
 */
export interface IAutoMovieModelFragment {
  /** Fragment id, unique in the model. */
  id: string;

  /**
   * The parts it takes; each belongs to at most one fragment.
   *
   * @minItems 1
   */
  parts: readonly string[];

  /**
   * Breaks the parts into their loose solids, such as the `loose` blocks of a
   * `masonry`. Solid `n` leaves alone as the fragment `<id>-<n>`, under the number
   * it is published with, and the others stay. It takes no `sites`.
   */
  each?: "loose";

  /**
   * Sites that leave with it. Joints whose carried parts all leave, and the sites
   * that ride them, leave without being named.
   */
  sites?: readonly string[];
}
