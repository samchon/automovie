import type {
  IAutoMovieCompiledFilmEffect,
  IAutoMovieFilmTimeline,
  IAutoMovieProductionFrameRate,
  IAutoMovieVerifyProductionFilmEffectPopulation,
} from "@automovie/interface";

import { AutoMovieEngineFilmEffectRuntimeError } from "../../effectRuntime/AutoMovieEngineFilmEffectRuntimeError";
import { productionFilmEffectEditFingerprint } from "./productionFilmEffectEditFingerprint";
import { productionFilmEffectTimelineFrameRate } from "./productionFilmEffectTimelineFrameRate";
import { sortProductionFilmEffectCues } from "./sortProductionFilmEffectCues";
import { validateProductionFilmEffectRuntime } from "./validateProductionFilmEffectRuntime";

export function verifyProductionFilmEffectPopulation(
  props: IAutoMovieVerifyProductionFilmEffectPopulation.IProps,
): void {
  const frameRate: IAutoMovieProductionFrameRate =
    productionFilmEffectTimelineFrameRate(props.timeline);
  const editFingerprint: string = productionFilmEffectEditFingerprint(
    props.timeline,
  );
  const cues: IAutoMovieFilmTimeline["tracks"]["effects"] =
    sortProductionFilmEffectCues(props.timeline.tracks.effects);
  if (props.effects.length !== cues.length)
    throw new AutoMovieEngineFilmEffectRuntimeError(
      "film-effect-runtime-invalid",
      `Film effect runtime population has ${props.effects.length} entries; the current timeline requires ${cues.length}.`,
    );
  for (let index: number = 0; index < props.effects.length; index++) {
    const runtime: IAutoMovieCompiledFilmEffect | undefined =
      props.effects[index];
    if (runtime === undefined)
      throw new AutoMovieEngineFilmEffectRuntimeError(
        "film-effect-runtime-invalid",
        `Film effect runtime entry ${index} is absent from the current timeline population.`,
      );
    const cue: IAutoMovieFilmTimeline["tracks"]["effects"][number] =
      cues[index]!;
    validateProductionFilmEffectRuntime(runtime);
    if (
      runtime.film !== props.timeline.id ||
      runtime.compileFingerprint !== props.timeline.inputFingerprint ||
      runtime.editFingerprint !== editFingerprint ||
      runtime.frameRate.numerator !== frameRate.numerator ||
      runtime.frameRate.denominator !== frameRate.denominator ||
      runtime.effect.id !== cue.id ||
      runtime.effect.zone !== cue.zone ||
      runtime.startFrame !== cue.startFrame ||
      runtime.endFrame !== cue.startFrame + cue.durationFrames ||
      runtime.effect.intensity.from !== cue.intensity ||
      runtime.effect.intensity.to !== cue.intensity
    )
      throw new AutoMovieEngineFilmEffectRuntimeError(
        "film-effect-runtime-invalid",
        `Film effect runtime entry ${index} differs from current timeline cue "${cue.id}" in identity, clock, zone, interval, or intensity.`,
      );
  }
}
