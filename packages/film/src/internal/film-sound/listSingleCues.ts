import type { IAutoMovieFilmSound } from "@automovie/interface";

/** The cues of a sound list with their places in it, the first one of each id. */
export function listSingleCues(
  cues: readonly IAutoMovieFilmSound.ICue[],
): readonly { readonly cue: IAutoMovieFilmSound.ICue; readonly index: number }[] {
  const known: Set<string> = new Set();
  return cues.flatMap((cue: IAutoMovieFilmSound.ICue, index: number) => {
    if (known.has(cue.id)) return [];
    known.add(cue.id);
    return [{ cue, index }];
  });
}
