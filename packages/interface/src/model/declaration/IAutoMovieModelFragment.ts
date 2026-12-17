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
   * Sites that leave with it. Joints whose carried parts all leave, and the sites
   * that ride them, leave without being named.
   */
  sites?: readonly string[];
}
