import type {
  IAutoMovieFilmSound,
  IAutoMovieMixFilmSound,
} from "@automovie/interface";

/**
 * The line as the sound plan places it, over its speech span.
 */
export function spokenLineSpan(
  line: IAutoMovieFilmSound.ILine,
  endFrame: number,
): IAutoMovieMixFilmSound.ILine["line"] {
  return {
    id: line.id,
    text: line.text,
    language: line.language,
    ...(line.speaker === undefined ? {} : { speaker: line.speaker }),
    startFrame: line.startFrame,
    endFrame,
    ...(line.fadeInSeconds === undefined ? {} : { fadeInSeconds: line.fadeInSeconds }),
    ...(line.fadeOutSeconds === undefined ? {} : { fadeOutSeconds: line.fadeOutSeconds }),
    ...(line.place === undefined ? {} : { place: structuredClone(line.place) }),
    ...(line.source === undefined ? {} : { source: structuredClone(line.source) }),
    ...(line.room === undefined ? {} : { room: line.room }),
  };
}
