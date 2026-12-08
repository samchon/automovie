import { IAutoMovieSemanticMask } from "@automovie/interface";

import { canonicalSemanticMaskPayload } from "./canonicalSemanticMaskPayload";
import { verifySemanticMask } from "./verifySemanticMask";

export function renderSemanticMaskSidecar(
  mask: IAutoMovieSemanticMask,
): string {
  verifySemanticMask(mask);
  return `${JSON.stringify(
    { ...canonicalSemanticMaskPayload(mask), digest: mask.digest },
    null,
    2,
  )}\n`;
}
