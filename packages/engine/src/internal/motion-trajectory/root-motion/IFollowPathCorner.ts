/**
 * A corner's half window and its facing by the window's ratio.
 */
export interface IFollowPathCorner {
  half: number;
  blend: (u: number) => number;
}
