/** The end of a bone that a bent hinge bares: a drum along the axis of the hinge. */
export interface IBoneEnd {
  /** The bone below the hinge. Its flexion bares the end of the bone above. */
  readonly bone: string;

  /** Breadth of the drum along the axis of the hinge, with the skin over it, metres. */
  readonly breadth: number;

  /**
   * How square the drum is in section: the exponent of its superellipse. 2 is an ellipse, and
   * a greater one fills the corners.
   */
  readonly square: number;

  /**
   * How far along the limb from the joint the skin lies on the end, as shares of half its
   * breadth: whole up to the first, not at all from the second.
   */
  readonly reach: readonly [whole: number, none: number];

  /** Flexion at which the end starts to show and at which it is bare, degrees. */
  readonly bared: readonly [from: number, to: number];
}
