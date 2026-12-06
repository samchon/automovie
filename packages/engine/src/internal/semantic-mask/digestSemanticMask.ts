import { IAutoMovieSemanticMask } from "@automovie/interface";
import { canonicalSemanticMaskPayload } from "./canonicalSemanticMaskPayload";
import { digestRenderText } from "../render-id-encoding/digestRenderText";

export function digestSemanticMask(
  mask: Omit<IAutoMovieSemanticMask, "digest">,
): string {
  return digestRenderText(
    JSON.stringify(canonicalSemanticMaskPayload(mask)),
  );
}
