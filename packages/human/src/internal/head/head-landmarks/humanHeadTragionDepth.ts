import type { IHumanTragionFrame } from "../head-layout/IHumanTragionFrame";

/** Resolve the posterior branch of the t-n sphere at a selected height. */
export function humanHeadTragionDepth(
  frame: IHumanTragionFrame,
  vertical: number,
): number {
  const squared: number = frame.sagittalSquared - vertical * vertical;
  // Detects arithmetic overflow from squaring vertical offset.
  if (squared <= 0 || squared === Infinity)
    throw new Error("Tragion height and breadth cannot span the t-n chord");
  return Math.sqrt(squared);
}
