import { IAutoMovieSemanticMask } from "@automovie/interface";

import { AutoMovieEngineSemanticMaskVerificationError } from "../../render/AutoMovieEngineSemanticMaskVerificationError";
import { SEMANTIC_MASK_PROTOCOL } from "./SEMANTIC_MASK_PROTOCOL";
import { SEMANTIC_MASK_VERSION } from "./SEMANTIC_MASK_VERSION";
import { digestSemanticMask } from "./digestSemanticMask";
import { invalidSemanticMask } from "./invalidSemanticMask";
import { verifySemanticMaskSchema } from "./verifySemanticMaskSchema";

export function verifySemanticMask(
  mask: IAutoMovieSemanticMask,
): void {
  if (
    Object.hasOwn(mask, "version") === false ||
    Object.hasOwn(mask, "protocol") === false
  )
    invalidSemanticMask(
      "semantic mask requires explicit version and protocol fields",
    );
  const version: number = mask.version;
  const protocol: string = mask.protocol;
  if (version !== SEMANTIC_MASK_VERSION || protocol !== SEMANTIC_MASK_PROTOCOL)
    throw new AutoMovieEngineSemanticMaskVerificationError(
      "unsupported",
      `unsupported semantic mask ${String(version)}/${protocol}; expected ${SEMANTIC_MASK_VERSION}/${SEMANTIC_MASK_PROTOCOL}`,
    );
  verifySemanticMaskSchema(mask);
  const expected: string = digestSemanticMask(mask);
  if (mask.digest !== expected)
    throw new AutoMovieEngineSemanticMaskVerificationError(
      "digest-mismatch",
      `semantic mask digest mismatch: declared ${mask.digest}, canonical ${expected}`,
    );
}
