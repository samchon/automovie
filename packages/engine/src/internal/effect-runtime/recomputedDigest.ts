import type { IAutoMovieCompiledFilmEffect } from "@automovie/interface";

import { AutoMovieEngineFilmEffectRuntimeError } from "../../effectRuntime/AutoMovieEngineFilmEffectRuntimeError";
import { AutoMovieEngineRenderTarget } from "../../render/AutoMovieEngineRenderTarget";
import { AutoMovieEngineCanonicalJson } from "../../text/AutoMovieEngineCanonicalJson";
import { AutoMovieEngineCanonicalJsonError } from "../../text/AutoMovieEngineCanonicalJsonError";

/** Digest one record, refusing a value canonical JSON cannot encode. */
export function recomputedDigest(
  runtime: IAutoMovieCompiledFilmEffect,
  value: object,
): string {
  try {
    return AutoMovieEngineRenderTarget.autoMovieRenderDigest(
      AutoMovieEngineCanonicalJson.canonicalize(value),
    );
  } catch (error) {
    if (error instanceof AutoMovieEngineCanonicalJsonError)
      throw new AutoMovieEngineFilmEffectRuntimeError(
        "film-effect-runtime-invalid",
        `Film effect runtime "${runtime.effect.id}" holds a value canonical JSON cannot encode: ${error.message}`,
      );
    throw error;
  }
}
