import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";

/** The moments of a capture in playing order; moments of one instant keep theirs. */
export function orderTimes(times: readonly IMotionCaptureCase.ITime[]): IMotionCaptureCase.ITime[] {
  const out: IMotionCaptureCase.ITime[] = [];
  for (const item of times) {
    let index = out.length;
    while (index > 0 && out[index - 1]!.time > item.time) --index;
    out.splice(index, 0, item);
  }
  return out;
}
