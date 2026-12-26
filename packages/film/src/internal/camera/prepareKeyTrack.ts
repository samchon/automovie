import type {
  AutoMovieCompilerSide,
  IAutoMovieShotEasing,
} from "@automovie/interface";

import type { IKeySegment } from "./IKeySegment";
import { prepareShotEasing } from "./prepareShotEasing";

/**
 * Bind keys in time and find what one instant reads: one key alone, or two and
 * the eased share of the way between them. Outside the keys the nearest holds.
 *
 * Only a `step` jumps, and it does so at its next key. Read from the left, that
 * instant still shows the key before.
 *
 * @returns Null when the times are negative, do not increase or are fewer than
 *   two, or when an easing leaves its square.
 */
export function prepareKeyTrack(
  keys: readonly { readonly seconds: number; readonly easing?: IAutoMovieShotEasing }[],
): ((second: number, side?: AutoMovieCompilerSide) => IKeySegment) | null {
  const eases: ((share: number) => number)[] = [];
  let previous: number = -Infinity;
  for (const { seconds, easing } of keys) {
    const ease: ReturnType<typeof prepareShotEasing> = prepareShotEasing(
      easing,
    );
    if (!ease || !(seconds >= 0 &&
      seconds > previous &&
      seconds < Infinity))
      return null;
    eases.push(ease);
    previous = seconds;
  }
  const last: number = keys.length - 1;
  if (last < 1) return null;
  const times: Float64Array = Float64Array.from(
    keys,
    ({ seconds }): number => seconds,
  );
  const steps: Uint8Array = Uint8Array.from(
    keys,
    ({ easing }): number => (easing === "step" ? 1 : 0),
  );
  return (second: number, side?: AutoMovieCompilerSide): IKeySegment => {
    if (second <= times[0]!) return { from: 0, to: 0, share: 0 };
    if (second >= times[last]!) {
      if (side === "left" && second === times[last]! && steps[last - 1] === 1)
        return { from: last - 1, to: last - 1, share: 0 };
      return { from: last, to: last, share: 0 };
    }
    let from: number = 0;
    let to: number = last;
    while (to - from > 1) {
      const mid: number = (from + to) >> 1;
      if (times[mid]! <= second) from = mid;
      else to = mid;
    }
    if (
      side === "left" &&
      from > 0 &&
      times[from] === second &&
      steps[from - 1] === 1
    )
      return { from: from - 1, to: from - 1, share: 0 };
    const share: number = eases[from]!(
      (second - times[from]!) / (times[to]! - times[from]!),
    );
    return share <= 0
      ? { from, to: from, share: 0 }
      : share >= 1
        ? { from: to, to, share: 0 }
        : { from, to, share };
  };
}
