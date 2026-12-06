import type {
  IAutoMovieCompiledFilmEffect,
  IAutoMovieProductionFrameRate,
} from "@automovie/interface";

import { AutoMovieEngineFilmEffectRuntimeError } from "../../effectRuntime/AutoMovieEngineFilmEffectRuntimeError";
import { AutoMovieEngineProduction } from "../../film/AutoMovieEngineProduction";
import { productionFilmEffectFrameRate } from "./productionFilmEffectFrameRate";
import { recomputedDigest } from "./recomputedDigest";

export function validateProductionFilmEffectRuntime(
  runtime: IAutoMovieCompiledFilmEffect,
): void {
  if (
    runtime.version !== 1 ||
    runtime.owner !== "film" ||
    runtime.clock !== "timeline-frame" ||
    runtime.startFrame < 0 ||
    runtime.endFrame <= runtime.startFrame
  )
    throw new AutoMovieEngineFilmEffectRuntimeError(
      "film-effect-runtime-invalid",
      `Film effect runtime "${runtime.effect.id}" has an unsupported version, owner, clock, or interval.`,
    );
  const frameRate: IAutoMovieProductionFrameRate =
    productionFilmEffectFrameRate(
      runtime.frameRate,
      "film-effect-runtime-invalid",
    );
  if (
    runtime.frameRate.numerator !== frameRate.numerator ||
    runtime.frameRate.denominator !== frameRate.denominator ||
    runtime.effect.version !== 1 ||
    runtime.effect.intensity.from !== runtime.effect.intensity.to ||
    runtime.effect.intensity.from < 0 ||
    runtime.effect.intensity.from > 1
  )
    throw new AutoMovieEngineFilmEffectRuntimeError(
      "film-effect-runtime-invalid",
      `Film effect runtime "${runtime.effect.id}" has a noncanonical frame rate or malformed inner film effect.`,
    );
  const expectedEffectDigest: string = recomputedDigest(runtime, {
    ...runtime.effect,
    digest: undefined,
  });
  const expectedRuntimeDigest: string = recomputedDigest(runtime, {
    ...runtime,
    digest: undefined,
  });
  if (
    runtime.effect.digest !== expectedEffectDigest ||
    runtime.digest !== expectedRuntimeDigest ||
    runtime.effect.start !==
      AutoMovieEngineProduction.productionFrameBoundaryToSeconds({
        frame: runtime.startFrame,
        frameRate,
      }) ||
    runtime.effect.end !==
      AutoMovieEngineProduction.productionFrameBoundaryToSeconds({
        frame: runtime.endFrame,
        frameRate,
      }) ||
    runtime.effect.fixedStepDuration !==
      frameRate.denominator / frameRate.numerator
  )
    throw new AutoMovieEngineFilmEffectRuntimeError(
      "film-effect-runtime-invalid",
      `Film effect runtime "${runtime.effect.id}" differs from its content digest or exact frame clock.`,
    );
}
