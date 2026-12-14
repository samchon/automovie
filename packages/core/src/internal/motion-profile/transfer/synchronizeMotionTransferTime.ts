import type { IMotionProfileTransferBlock } from "./IMotionProfileTransferBlock";

/** Find the earliest common time at or above all minima and the requested time. */
export function synchronizeMotionTransferTime(
  blocks: readonly IMotionProfileTransferBlock[],
  least: number,
): number {
  let time = blocks.reduce(
    (latest, block) => Math.max(latest, block.fastest.end),
    least,
  );
  const intervals = blocks.flatMap((block) => block.blocked)
    .sort((a, b) => a.left.end - b.left.end);
  for (const { left, right } of intervals)
    if (left.end < time && time < right.end) time = right.end;
  return time;
}
