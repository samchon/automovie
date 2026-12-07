import type { IAutoMovieFilmEffectCurrentIdentity } from "@automovie/interface";

import { AutoMovieEngineFilmEffectRuntimeError } from "../../effectRuntime/AutoMovieEngineFilmEffectRuntimeError";
import { AutoMovieEngineSha256DigestPattern } from "../../validation/AutoMovieEngineSha256DigestPattern";

export function validateProductionFilmEffectIdentity(
  identity: IAutoMovieFilmEffectCurrentIdentity,
): void {
  if (
    AutoMovieEngineSha256DigestPattern.test(identity.compileFingerprint) ===
      false ||
    AutoMovieEngineSha256DigestPattern.test(identity.editFingerprint) === false
  )
    throw new AutoMovieEngineFilmEffectRuntimeError(
      "film-effect-input-invalid",
      "Film effect compile and edit identities must be SHA-256 content digests.",
    );
}
