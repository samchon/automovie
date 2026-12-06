import type { IAutoMoviePhysicalFrame } from "@automovie/interface";

import type { ReadPhysicalPlaybackSegment } from "./ReadPhysicalPlaybackSegment";
import { readPhysicalPlaybackStep } from "./readPhysicalPlaybackStep";

/**
 * Read every stored segment at local film seconds `t` in `[0, end]`, as a fresh
 * frame keyed by body and bone.
 */
export function readPhysicalPlaybackFrame(
  bodies: ReadonlyMap<string, ReadonlyMap<string, ReadPhysicalPlaybackSegment>>,
  t: number,
  rate: number,
  end: number,
): IAutoMoviePhysicalFrame {
  const step: number = readPhysicalPlaybackStep(t, rate, end);
  const low: number = Math.floor(step);
  const u: number = step - low;
  return {
    time: t,
    bodies: Object.fromEntries(
      Array.from(
        bodies,
        ([body, bones]) =>
          [
            body,
            Object.fromEntries(
              Array.from(
                bones,
                ([bone, read]) => [bone, read(low, u)] as const,
              ),
            ),
          ] as const,
      ),
    ),
  };
}
