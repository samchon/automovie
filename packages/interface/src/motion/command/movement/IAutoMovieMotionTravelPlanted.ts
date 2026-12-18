/** A slide that takes up the body's leg so its tip stays on the support. */
export interface IAutoMovieMotionTravelPlanted {
  /** The planted tip. */
  readonly type: "planted";

  /** The free prismatic tip, travelling along +Y of the unturned root. */
  readonly link: string;
}
