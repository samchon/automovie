import { AutoMovieEngineSemanticMaskVerificationError } from "../../render/AutoMovieEngineSemanticMaskVerificationError";

/*
 * Raise one typed current-schema refusal.
 */
export function invalidSemanticMask(message: string): never {
  throw new AutoMovieEngineSemanticMaskVerificationError("invalid", message);
}
