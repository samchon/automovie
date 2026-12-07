import type {
  IAutoMovieDialogueExpressionLayers,
  IAutoMovieSampleDialogueExpression,
} from "@automovie/interface";

import { sampleDialogueVisemeWeights } from "./sampleDialogueVisemeWeights";

export function sampleDialogueExpression(
  props: IAutoMovieSampleDialogueExpression.IProps,
): IAutoMovieDialogueExpressionLayers {
  return {
    authored: props.authored,
    mouth: { visemes: sampleDialogueVisemeWeights(props) },
  };
}
