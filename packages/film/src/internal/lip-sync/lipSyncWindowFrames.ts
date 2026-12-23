export function lipSyncWindowFrames(fps: number, seconds: number): number {
  const frames: number = Math.ceil(seconds * fps);
  if (!Number.isSafeInteger(frames) || frames < 1)
    throw new RangeError("A lip-sync measurement needs a positive rate and window with an addressable frame window.");
  return frames;
}
