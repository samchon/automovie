import type { IAutoMovieCompilerLocation, IAutoMovieSequenceShot } from "@automovie/interface";

/** One use of a shot from its start to its end, at a place in a file where a test asks for the place. */
export function play(id: string, shot: IAutoMovieSequenceShot["shot"], location?: IAutoMovieCompilerLocation): IAutoMovieSequenceShot {
  return {
    type: "play", id, ...(location && { location }),
    shot, playbackRate: 1, trim: null, transition: null,
  };
}
