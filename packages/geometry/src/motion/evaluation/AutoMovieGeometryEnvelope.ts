import { prepareSmooth as smooth } from "../../internal/keyframes/envelopes/prepareSmooth";

/** Scalar envelopes for normalized animation progress. */
export namespace AutoMovieGeometryEnvelope {
  /**
   * Prepare cubic smoothstep with its input clamped to [0, 1].
   *
   * Godot 7c97c297793c, `core/math/math_funcs.h`, `Math::smoothstep`.
   */
  export const prepareSmooth = smooth;
}
