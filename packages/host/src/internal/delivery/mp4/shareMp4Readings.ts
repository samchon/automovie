import type { IAutoMovieHostDeliveryProbe } from "../../../delivery/IAutoMovieHostDeliveryProbe";
import type { IMp4File } from "./IMp4File";
import type { IMp4Movie } from "./IMp4Movie";
import { probeMovie } from "./probeMovie";
import { readMp4Movie } from "./readMp4Movie";

/** Keep parsing and presentation failures separate for the consumers of a finished file. */
export function shareMp4Readings(file: IMp4File): IMp4File {
  const movie = once(() => readMp4Movie(file));
  let kept: { key: string; read: () => IAutoMovieHostDeliveryProbe } | undefined;
  return {
    ...file,
    readings: {
      movie,
      probe(srgb) {
        const key = JSON.stringify([
          srgb.primaries,
          srgb.transfer,
          srgb.matrix,
          srgb.fullRange,
        ]);
        if (kept?.key !== key)
          kept = { key, read: once(() => probeMovie(movie(), srgb)) };
        return kept.read();
      },
    },
  };
}

function once<T extends IMp4Movie | IAutoMovieHostDeliveryProbe>(
  read: () => T,
): () => T {
  let answer: { value: T } | { error: unknown } | undefined;
  return (): T => {
    if (!answer) {
      try {
        answer = { value: read() };
      } catch (error) {
        answer = { error };
      }
    }
    if ("error" in answer) throw answer.error;
    return answer.value;
  };
}
