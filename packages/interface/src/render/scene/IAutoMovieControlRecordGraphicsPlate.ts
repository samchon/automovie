/**
 * The surface graphics alone as the beauty pass draws them, every other mesh
 * held out by depth, written as RGBA with straight alpha: the compositing
 * plate for legible screens and lettering.
 */
export interface IAutoMovieControlRecordGraphicsPlate {
  /** The pass. */
  pass: "graphics";

  /** Straight-alpha colour over a transparent background. */
  kind: "straight-alpha";
}
