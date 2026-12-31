import type { IStoredRenderCheckpoint } from "./IStoredRenderCheckpoint";

/** Keep directory order, excluding only the active render and successful removals. */
export function formerRenderCheckpoints(
  checkpoints: readonly IStoredRenderCheckpoint[],
  current: string,
  dropped: readonly IStoredRenderCheckpoint[],
): IStoredRenderCheckpoint[] {
  const removed = new Set(dropped);
  return checkpoints.filter(
    (checkpoint) => checkpoint.folder !== current && !removed.has(checkpoint),
  );
}
