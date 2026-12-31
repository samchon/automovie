/** The lengths of a closed ring from which the gap in it is bounded. */
export interface IRingChain {
  /** Radius of the sphere on which the end goes, metres, or `null` for a ring in a plane. */
  readonly radius: number | null;

  /** The joints on both ways to the end, each from the shared link on. */
  readonly sides: readonly (readonly IRingChain.IJoint[])[];
}
export namespace IRingChain {
  /** One joint, a hinge or a slide. */
  export interface IJoint {
    /** Number of its coordinate. */
    readonly coordinate: number;

    /** Value of the coordinate in the pose in which the lengths were taken. */
    readonly still: number;

    /** Radians that a hinge turns by one unit, 0 for a slide. In a plane both ways have the same sense. */
    readonly turn: number;

    /** Metres that a slide goes by one unit, 0 for a hinge. */
    readonly slide: number;

    /** Metres from a hinge to the next one or to the end in that pose. It is 0 for a slide and on a sphere. */
    readonly reach: number;
  }
}
