import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedSample,
} from "@automovie/interface";

import type { IPlayback } from "./IPlayback";
import { playMoment } from "./playMoment";
import { sampleBodies } from "./sampleBodies";

/** Read every asked body at one second and side. */
export function readStagedMotion(
  playback: IPlayback,
  second: number,
  side: AutoMovieCompilerSide,
  rated: boolean,
  cursor?: Int32Array,
  firstOf?: (body: number) => number,
): IAutoMovieStagedSample {
  const played = playMoment(playback, second, side, rated, cursor, firstOf);
  return {
    second,
    side,
    relations: Int32Array.from(played.section.relations),
    bodies: sampleBodies(playback, played),
  };
}
