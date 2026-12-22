import type {
  AutoMovieHumanoidRegion,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanHand,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One hand of a coupling and the surface that it closes on. */
export interface ICoupleHand {
  readonly row: Reader.IAction;
  readonly side: AutoMovieHumanSide;
  /** Whose region it goes to. */
  readonly owner: string;
  readonly region: AutoMovieHumanoidRegion;
  /** Where the fingers point in the bone of the region, null for the line of the region itself. */
  readonly fingers: IAutoMovieVector3 | null;
  readonly shape: IAutoMovieMotionHumanHand.Shape;
  /** The forearm that the hand holds under the region, null where it holds the region itself. */
  readonly wrist: { readonly row: Reader.IAction; readonly region: AutoMovieHumanoidRegion } | null;
}
