import type { IAutoMovieSemanticMask } from "../render/IAutoMovieSemanticMask";

/** The `kind: "semantic-mask"` variant of `IAutoMovieProductionMediaProbe`. */
export interface IAutoMovieProductionMediaProbeSemanticMask {
  /** Parsed and self-verifying semantic-mask sidecar JSON. */
  kind: "semantic-mask";

  /** Complete canonical palette reopened from resident bytes. */
  mask: IAutoMovieSemanticMask;
}
