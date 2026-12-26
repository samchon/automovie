/** What fills the gap between a skin and one that faces it, at a point. */
export interface ILoftGap {
  /** How much nearer the filling brings the point. Zero where nothing is filled. */
  readonly filled: number;
  /** Part of the way from the nearer of the two skins to the other one, one half in the middle. */
  readonly behind: number;
}
