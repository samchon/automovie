import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

/**
 * Frame of one person's nose, in millimetres. Its underside rises from the subnasale to the
 * front. Places count left of the midline, ahead along the underside from the subnasale, and
 * out of the nose square to it, so that a place inside the nose lies a negative way out.
 */
export interface IHumanNose {
  /** Half its width, from the midline to the wing. */
  readonly half: number;
  /** Way ahead from the subnasale to the tip. The size of the lower nose counts by it. */
  readonly long: number;
  /** Half the thickness of the wing, by which its free rim is round. */
  readonly rim: number;
  /** Half breadth of the septal support shared with the paired openings. */
  readonly septum: number;
  /** Cheek contacts from the inner orbit to the lower nasal bone, in millimetres out and left. */
  readonly wall?: readonly AutoMovieVector2Tuple[];
  /** The tip and the root on the midline, ahead and out. */
  readonly tip: AutoMovieVector2Tuple;
  readonly root: AutoMovieVector2Tuple;
  /** Widest place of the wing in the frame of the body. */
  readonly alare: AutoMovieVector3Tuple;
  /** Opening of the left nostril on the underside. */
  readonly nostril: IHumanNose.INostril;
  /** How far the underside rises for each millimetre that it runs forward. */
  readonly slope: number;
  /** Way out of the nose through its nostrils, in the frame of the body. */
  readonly out: AutoMovieVector3Tuple;
  /** A place in the frame of the body: left, up and forward. */
  place(left: number, ahead: number, out: number): AutoMovieVector3Tuple;
  /** How far ahead the skin of the face round the nose lies at such a place. */
  skin(left: number, out: number): number;
}

export namespace IHumanNose {
  /** A drop round its middle, in a plane that rises less than the underside. */
  export interface INostril {
    /** Rotated basal outline relative to the opening centre, forward and lateral in millimetres. */
    readonly profile: readonly AutoMovieVector2Tuple[];
    /** Outermost point of the rotated opening, in millimetres from the midline. */
    readonly outer: number;
    /** Way ahead of its rear end, where its plane meets the underside. */
    readonly rear: number;
    /** How far that plane falls out of the nose for each millimetre ahead. */
    readonly tilt: number;
    readonly left: number;
    readonly ahead: number;
    /** Its two axes. */
    readonly length: number;
    readonly breadth: number;
    /** Radians by which the front end of the longer axis leans to the midline. */
    readonly turned: number;
  }
}
