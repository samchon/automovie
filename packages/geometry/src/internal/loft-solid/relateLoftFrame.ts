import type { ILoftFrame } from "./ILoftFrame";
import { enterLoftFrame } from "./enterLoftFrame";

/** State a frame in the coordinates of another one. */
export function relateLoftFrame(
  base: ILoftFrame,
  frame: ILoftFrame | null,
): ILoftFrame {
  const inward: ILoftFrame = { axes: base.axes, origin: [0, 0, 0] };
  const { axes: [p, q, r], origin } = frame ??
    { axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], origin: [0, 0, 0] };
  return {
    axes: [
      enterLoftFrame(inward, ...p),
      enterLoftFrame(inward, ...q),
      enterLoftFrame(inward, ...r),
    ],
    origin: enterLoftFrame(base, ...origin),
  };
}
