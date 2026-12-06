import { IAutoMovieSemanticMask } from "@automovie/interface";
import { AutoMovieEngineRenderTarget } from "../../render/AutoMovieEngineRenderTarget";
import { canonicalSemanticMaskPayload } from "./canonicalSemanticMaskPayload";

export function digestSemanticMask(
  mask: Omit<IAutoMovieSemanticMask, "digest">,
): string {
  return AutoMovieEngineRenderTarget.autoMovieRenderDigest(
    JSON.stringify(canonicalSemanticMaskPayload(mask)),
  );
}
