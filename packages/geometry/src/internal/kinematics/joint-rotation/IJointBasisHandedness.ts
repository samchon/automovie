import type { IAutoMovieVector3 } from "@automovie/interface";

/** A basis's handedness and the twist axis an extraction reads against. */
export interface IJointBasisHandedness {
  /** +1 when flexion × abduction = +twist, else -1. */
  handed: 1 | -1;

  /** The twist axis times the handedness. */
  twistAxis: IAutoMovieVector3;
}
