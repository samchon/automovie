import type { IAutoMovieExpression } from "../../expression/IAutoMovieExpression";
import type { IAutoMovieHumanVisemeWeights } from "../../human/face/IAutoMovieHumanVisemeWeights";

/**
 * Authored emotion kept apart from the sampled dialogue mouth that layers over
 * it (`mouth-layer-over-authored-expression`).
 *
 * @todo Waits for the engine to drive the scalar channels that a model
 *   declares. Then those channels, and a table from sound to their weights,
 *   replace this type.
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
