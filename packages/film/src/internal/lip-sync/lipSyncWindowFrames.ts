import { AutoMovieFilmLipSync } from "../../sound/AutoMovieFilmLipSync";

export function lipSyncWindowFrames(fps: number): number {
  const frames: number = Math.ceil(AutoMovieFilmLipSync.windowSeconds * fps);
  if (!Number.isSafeInteger(frames) || frames < 1)
    throw new RangeError("A lip-sync measurement needs a positive rate with an addressable frame window.");
  return frames;
}
