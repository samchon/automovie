import type {
  IAutoMovieHingedArmSwivel,
  IAutoMovieHingedChainGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * An arm's hinged chain about its elbow, as its swivel places it.
 */
export interface IHumanArmSwivelChain {
  /** The elbow's flexion axis in the forearm's bone frame. */
  hinge: IAutoMovieVector3;

  /** The sign of clinical flexion on the rig's hinge angle. */
  sign: number;

  /** Clinical flexion at a zero rig angle, degrees. */
  neutral: number;

  /** Rig degrees of a clinical flexion; null for null. */
  rigAngle: (clinical: number | null) => number | null;

  /** The hinge's range in rig radians; none for an unlimited elbow. */
  range: IAutoMovieHingedChainGeometry["range"];

  /**
   * Prepare the chain whose end is an offset in the forearm's frame.
   *
   * @param endOffset The chain's end in the forearm's frame, metres.
   */
  chain: (
    endOffset: IAutoMovieVector3,
  ) => (
    upper: IAutoMovieHingedChainGeometry["upper"],
  ) => IAutoMovieHingedArmSwivel.IPrepared;
}
