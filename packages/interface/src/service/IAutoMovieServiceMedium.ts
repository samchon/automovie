/**
 * One thing the systems of a network carry: water, air, current, a signal, steam,
 * blood, grain on a belt.
 *
 * The network declares its media, so a new one is data. The declaration states
 * what the programs need to know about it and nothing else.
 */
export interface IAutoMovieServiceMedium {
  /** Stable medium identity within the network, such as `cold-water`. */
  id: string;

  /**
   * Units the capacity and demand of its systems may be stated in, at least one.
   * A system stated in any other unit is refused.
   *
   * The unit of a volumetric flow is spelled `cubic-meter-per-second`; a fluid
   * domain takes no other.
   */
  units: string[];

  /**
   * Whether it is a liquid that wets a floor it reaches in ordinary use.
   *
   * Only such a medium enters a wet zone's fluid domain at an inlet, and only
   * such a medium leaves it at a drain. Air, current and signals are not, and
   * neither is the water of a sprinkler main, which stands still until a fire.
   */
  liquid: boolean;
}
