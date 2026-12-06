import { AutoMovieEngineSemanticMaskVerificationError } from "../../render/AutoMovieEngineSemanticMaskVerificationError";

export function semanticMaskVerificationFailure(
  error: unknown,
): "unsupported" | "invalid" | "digest-mismatch" | null {
  return error instanceof AutoMovieEngineSemanticMaskVerificationError
    ? error.reason
    : null;
}
