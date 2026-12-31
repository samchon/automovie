import type { IClipFrame } from "./IClipFrame";

/** Link each sample to the nearest native key on either side, stopping at each cut. */
export function prepareClipNeighbours(
  frames: readonly Pick<IClipFrame, "time" | "jumps">[],
  times: ReadonlySet<number>,
): (index: number, side: -1 | 1) => readonly number[] {
  const before = new Int32Array(frames.length);
  const after = new Int32Array(frames.length);
  let prior: number = -1;
  let waiting: number = 0;
  for (let i = 0; i < frames.length; ++i) {
    const frame = frames[i]!;
    before[i] = prior;
    if (times.has(frame.time)) {
      after.fill(i, waiting, i);
      waiting = i;
      prior = i;
    }
    if (frame.jumps) {
      after.fill(-1, waiting, i + 1);
      waiting = i + 1;
      prior = -1;
    }
  }
  after.fill(-1, waiting);
  return (index, side) => {
    const row: Int32Array = side === -1 ? before : after;
    const nearest: number = row[index]!;
    if (nearest < 0) return [];
    const second: number = row[nearest]!;
    return second < 0 ? [nearest] : [nearest, second];
  };
}
