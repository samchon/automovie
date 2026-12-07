import type { IAutoMovieFilmTimeline } from "@automovie/interface";

import { AutoMovieEngineText } from "../../text/AutoMovieEngineText";

export function sortProductionFilmEffectCues(
  cues: IAutoMovieFilmTimeline["tracks"]["effects"],
): IAutoMovieFilmTimeline["tracks"]["effects"] {
  return [...cues].sort(
    (
      left: IAutoMovieFilmTimeline["tracks"]["effects"][number],
      right: IAutoMovieFilmTimeline["tracks"]["effects"][number],
    ): number =>
      left.startFrame - right.startFrame ||
      AutoMovieEngineText.compareCodeUnits(left.id, right.id),
  );
}
