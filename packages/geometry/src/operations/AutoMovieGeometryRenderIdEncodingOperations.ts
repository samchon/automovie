import { digestRenderText as internalDigestRenderText } from "../internal/render-id-encoding/digestRenderText";
import { hashRenderId32 as internalHashRenderId32 } from "../internal/render-id-encoding/hashRenderId32";

/** Shared render id encoding operations. */
export namespace AutoMovieGeometryRenderIdEncodingOperations {
  export const digestRenderText = internalDigestRenderText;
  export const hashRenderId32 = internalHashRenderId32;
}
