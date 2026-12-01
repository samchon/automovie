import { IAutoMovieSequenceEntry } from "@automovie/interface";
import type { IAutoMoviePlaybackEntry } from "@automovie/interface";

/*
 * Whether the incoming entry hard-cuts into the same shot at the source second
 * where the outgoing one stopped.
 */
export function resumesShot(
  shots: readonly IAutoMovieSequenceEntry[],
  outgoing: IAutoMoviePlaybackEntry,
  incoming: IAutoMoviePlaybackEntry,
): boolean {
  if (incoming.entry !== outgoing.entry + 1 || incoming.shot !== outgoing.shot)
    return false;
  const left: IAutoMovieSequenceEntry = shots[outgoing.entry]!;
  const right: IAutoMovieSequenceEntry = shots[incoming.entry]!;
  if (right.transition !== null || right.trim === null) return false;
  const end: number =
    left.exactSourceEnd ??
    (left.trim === null
      ? outgoing.offset + outgoing.played * (outgoing.playbackRate ?? 1)
      : left.trim.start + left.trim.duration);
  return end === right.trim.start;
}
