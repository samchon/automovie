import type { IClipFrame } from "./IClipFrame";
import type { IClipNeighbour } from "./IClipNeighbour";

/**
 * The two samples beside another one from which its rate is read: one on each side, at an
 * end the two nearest, and never one behind a jump. A recording that repeats goes on
 * over its seam. Alone, a sample has no neighbour and no rate.
 */
export function findClipNeighbours(
  frames: readonly Pick<IClipFrame, "time" | "jumps">[],
  index: number,
  repeats: boolean,
): readonly IClipNeighbour[] {
  const last: number = frames.length - 1;
  const { time } = frames[index]!;
  if (
    repeats &&
    last > 1 &&
    (index === 0 ||
    index === last) &&
    !frames[0]!.jumps &&
    !frames[last -
    1]!.jumps
  )
    return [
      { index: last - 1, from: last, seconds: frames[last - 1]!.time - frames[last]!.time },
      { index: 1, from: 0, seconds: frames[1]!.time - frames[0]!.time },
    ];
  const beside = (step: -1 | 1): readonly number[] => {
    const found: number[] = [];
    for (
      let at: number = index +
      step;
      at >= 0 && at <= last && found.length < 2;
      at += step
    ) {
      if (frames[Math.min(at, at - step)]!.jumps) break;
      found.push(at);
    }
    return found;
  };
  const before: readonly number[] = beside(-1);
  const behind: readonly number[] = beside(1);
  const chosen: readonly number[] = before.length && behind.length
    ? [before[0]!, behind[0]!]
    : [...before, ...behind];
  return chosen.map((at) => ({
    index: at,
    from: index,
    seconds: frames[at]!.time - time,
  }));
}
