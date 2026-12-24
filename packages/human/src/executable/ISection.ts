/** The reach and the girth of a cut's hull in a frame of its own, `x` to the front and `y` to the side. */
export interface ISection {
  readonly front: number;
  readonly back: number;
  readonly lateral: number;
  readonly medial: number;

  /** How far to the front the widest lateral point lies. */
  readonly widest: number;
  readonly girth: number;
}
