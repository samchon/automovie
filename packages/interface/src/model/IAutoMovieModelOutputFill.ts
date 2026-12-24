/**
 * How full a part is that lies in a vessel, such as a drink, a powder or gravel.
 *
 * The part is the closed room that the contents fill when it is full. Of it the lower
 * share is drawn, below a plane that stays level however the vessel tilts. How fast an
 * amount leaves or arrives is what the channel does over time.
 */
export interface IAutoMovieModelOutputFill {
  /** The variant. */
  type: "fill";

  /** Id of the part. */
  part: string;

  /**
   * Share of the room that is full at rest.
   *
   * @minimum 0
   * @maximum 1
   */
  share: number;

  /**
   * Greatest slope at which its surface stands still, degrees. Absent, 0, as for a
   * liquid.
   *
   * @minimum 0
   * @maximum 90
   */
  repose?: number;

  /**
   * Density of what lies in it, kilograms per cubic metre. Whoever carries the model
   * then bears its contents as far as the room is full. The mass of the model stays that
   * of the empty vessel. Absent, the contents are only drawn.
   *
   * @minimum 0
   */
  density?: number;
}
