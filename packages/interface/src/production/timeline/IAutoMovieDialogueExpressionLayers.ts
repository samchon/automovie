import type { IAutoMovieExpression } from "../../expression/IAutoMovieExpression";
import type { IAutoMovieHumanVisemeWeights } from "../../human/face/IAutoMovieHumanVisemeWeights";

/**
 * Authored emotion kept apart from the sampled dialogue mouth that layers over
 * it (`mouth-layer-over-authored-expression`).
 */
export interface IAutoMovieDialogueExpressionLayers {
  /** Unchanged authored expression layer. */
  authored: IAutoMovieExpression | null;

  /** The mouth at the sampled frame. */
  mouth: IAutoMovieDialogueExpressionLayers.IMouth;
}

/** Named shapes of `IAutoMovieDialogueExpressionLayers`. */
export namespace IAutoMovieDialogueExpressionLayers {
  /** The `mouth` of `IAutoMovieDialogueExpressionLayers`. */
  export interface IMouth {
    /** Coarticulated MPEG-4 viseme weights, each in [0, 1] and summing to 1. */
    visemes: IAutoMovieHumanVisemeWeights;
  }
}
