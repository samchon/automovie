import type { IClipSpan } from "./IClipSpan";
import type { IClipTouch } from "./IClipTouch";

/**
 * One factor for all lengths from the chains that touch, each weighted by its time.
 *
 * A recording has no loads. The time for which a chain touches stands for the share of
 * the body that it bears. One number serves the whole recording, because a factor that
 * changed with the bearing chain would bend the way.
 *
 * @returns The factor, or `null` when nothing touches.
 */
export function measureClipScale(
  touches: readonly IClipTouch[],
  spans: readonly IClipSpan[],
): number | null {
  let time: number = 0;
  let sum: number = 0;
  for (const { contact, during } of spans) {
    time += during.end - during.start;
    sum += (during.end - during.start) * touches[contact]!.ratio;
  }
  return time > 0 ? sum / time : null;
}
