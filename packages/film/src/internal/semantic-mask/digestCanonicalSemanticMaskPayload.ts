import { AutoMovieGeometryRenderIdEncodingOperations } from "@automovie/geometry";
import type { IAutoMovieSemanticMask } from "@automovie/interface";

const digestRenderText = AutoMovieGeometryRenderIdEncodingOperations.digestRenderText;

/** Hash a semantic mask payload in its canonical field and collection order. */
export function digestCanonicalSemanticMaskPayload(
  payload: Omit<IAutoMovieSemanticMask, "digest">,
): string {
  return digestRenderText(JSON.stringify(payload));
}
