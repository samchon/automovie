import type { IAutoMovieFilmTimeline } from "@automovie/interface";

import { AutoMovieEngineFilmEffectRuntimeError } from "../../effectRuntime/AutoMovieEngineFilmEffectRuntimeError";

export function validateFilmEffectCue(
  cue: IAutoMovieFilmTimeline["tracks"]["effects"][number],
): void {
  if (
    cue.recipe !== "world-zone" ||
    cue.startFrame < 0 ||
    cue.durationFrames <= 0 ||
    // The end frame is a frame index, so it must stay an exact integer.
    cue.startFrame + cue.durationFrames > Number.MAX_SAFE_INTEGER ||
    cue.intensity < 0 ||
    cue.intensity > 1
  )
    throw new AutoMovieEngineFilmEffectRuntimeError(
      "film-effect-input-invalid",
      `Film effect cue "${cue.id}" has an invalid recipe, frame interval, or intensity.`,
    );
}
