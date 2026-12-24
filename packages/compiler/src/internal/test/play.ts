import type { IAutoMovieSequenceShot } from "@automovie/interface";

/** One use of a shot from its start to its end. */
export function play(id: string, shot: IAutoMovieSequenceShot["shot"], line: number = 1): IAutoMovieSequenceShot {
  return {
    type: "play", id, location: { file: id + ".ts", line, column: 1 },
    shot, playbackRate: 1, trim: null, transition: null,
  };
}
