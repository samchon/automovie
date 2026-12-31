import type { IMotionKey } from "./IMotionKey";

/** The first key at or after the pose owns the proof of its incoming chord. */
export function readMotionKeys<T, Result extends T | Promise<T>>(
  keys: readonly IMotionKey<T>[],
  pose: number,
  blend: (from: T, to: T, share: number) => T,
  solve: (pose: number) => Result,
): T | Result {
  let low: number = 0;
  let high: number = keys.length;
  while (low < high) {
    const middle: number = low + Math.floor((high - low) / 2);
    if (keys[middle]!.pose < pose) low = middle + 1;
    else high = middle;
  }
  const next: IMotionKey<T> | undefined = keys[low];
  if (next && pose === next.pose) return next.value;
  if (low === 0 || !next?.certified) return solve(pose);
  const previous: IMotionKey<T> = keys[low - 1]!;
  return blend(previous.value, next.value, (pose - previous.pose) / (next.pose - previous.pose));
}
