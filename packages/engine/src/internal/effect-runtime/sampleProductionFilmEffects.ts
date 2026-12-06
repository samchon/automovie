import type {
  IAutoMovieCompiledFilmEffect,
  IAutoMovieProductionFilmEffectSample,
  IAutoMovieSampleProductionFilmEffects,
} from "@automovie/interface";

import { AutoMovieEngineFilmEffectRuntimeError } from "../../effectRuntime/AutoMovieEngineFilmEffectRuntimeError";
import { AutoMovieEngineProduction } from "../../film/AutoMovieEngineProduction";
import { prepareEffectSample } from "./prepareEffectSample";
import { validateProductionFilmEffectIdentity } from "./validateProductionFilmEffectIdentity";
import { validateProductionFilmEffectRuntime } from "./validateProductionFilmEffectRuntime";

export function sampleProductionFilmEffects(
  props: IAutoMovieSampleProductionFilmEffects.IProps,
): IAutoMovieProductionFilmEffectSample[] {
  validateProductionFilmEffectIdentity(props.identity);
  if (props.timelineFrame < 0)
    throw new AutoMovieEngineFilmEffectRuntimeError(
      "film-effect-input-invalid",
      `Film effect timeline frame ${props.timelineFrame} must be a nonnegative safe integer.`,
    );
  if (props.cameraDistance !== undefined && props.cameraDistance < 0)
    throw new AutoMovieEngineFilmEffectRuntimeError(
      "film-effect-input-invalid",
      `Film effect camera distance ${props.cameraDistance} must be nonnegative.`,
    );
  return props.effects.map(
    (
      runtime: IAutoMovieCompiledFilmEffect,
    ): IAutoMovieProductionFilmEffectSample => {
      validateProductionFilmEffectRuntime(runtime);
      if (
        runtime.production !== props.identity.production ||
        runtime.film !== props.identity.film ||
        runtime.compileFingerprint !== props.identity.compileFingerprint ||
        runtime.editFingerprint !== props.identity.editFingerprint
      )
        throw new AutoMovieEngineFilmEffectRuntimeError(
          "film-effect-runtime-stale",
          `Film effect runtime "${runtime.effect.id}" differs from the current production, film, compile, or edit identity.`,
        );
      return {
        runtime: structuredClone(runtime),
        sample: prepareEffectSample(runtime.effect)(
          AutoMovieEngineProduction.productionFrameBoundaryToSeconds({
            frame: props.timelineFrame,
            frameRate: runtime.frameRate,
          }),
          props.cameraDistance,
        ),
      };
    },
  );
}
