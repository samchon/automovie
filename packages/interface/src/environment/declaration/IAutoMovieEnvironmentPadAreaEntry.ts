/**
 * The footprint of a `building` or a `mass`, its lowest storey's walls included.
 */
export interface IAutoMovieEnvironmentPadAreaEntry {
  /** Discriminator. */
  type: "entry";

  /** Id of the entry. */
  entry: string;
}
