import { IAutoMovieSemanticMask } from "@automovie/interface";

import { digestRenderText } from "../render-id-encoding/digestRenderText";
import { canonicalSemanticMaskPayload } from "./canonicalSemanticMaskPayload";

export function digestSemanticMask(
  mask: Omit<IAutoMovieSemanticMask, "digest">,
): string {
  return digestRenderText(JSON.stringify(canonicalSemanticMaskPayload(mask)));
}
