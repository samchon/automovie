import { AutoMovieGeometrySpeechOperations as Speech } from "@automovie/geometry";
import type { IAutoMovieHumanVisemeWeights } from "@automovie/interface";

import type { AutoMovieFilmSound } from "../../sound/AutoMovieFilmSound";

export function sampleDialogueVisemeWeights(
  props: AutoMovieFilmSound.IVisemeFrame,
): IAutoMovieHumanVisemeWeights {
  if (props.fps <= 0)
    throw new Error("dialogue viseme frame and rate must be positive");
  return Speech.prepareVisemes(props.timeline.ranges, props.fps)(props.frame);
}
