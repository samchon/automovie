import type {
  IAutoMovieSoundLayout,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { ILoudnessMeterState } from "./ILoudnessMeterState";
import { createLoudnessMeterState } from "./createLoudnessMeterState";

/** Hold the filter and optional peak ring for one synchronous measurement. */
export function withLoudnessMeter<T>(
  speakers: number | readonly IAutoMovieSoundLayout.ISpeaker[],
  sampleRate: number,
  trackPeak: boolean,
  work: IAutoMovieWorkObserver | undefined,
  measure: (state: ILoudnessMeterState) => T,
): T {
  let release: (() => void) | undefined;
  try {
    const state = createLoudnessMeterState(
      speakers,
      sampleRate,
      trackPeak,
      work && ((bytes): void => {
        release = work.reserve(bytes);
      }),
    );
    return measure(state);
  } finally {
    release?.();
  }
}
