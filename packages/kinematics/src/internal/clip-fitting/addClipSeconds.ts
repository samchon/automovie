import type { ClipFrameReader } from "./ClipFrameReader";
import type { IClipFrame } from "./IClipFrame";

/** The samples of a recording with further seconds among them. One that is there stays alone. */
export function addClipSeconds(
  read: ClipFrameReader,
  frames: readonly IClipFrame[],
  seconds: readonly number[],
): readonly IClipFrame[] {
  const known: ReadonlySet<number> = new Set(frames.map(({ time }) => time));
  const arrivals = new Set<IClipFrame>();
  for (let i = 1; i < frames.length; ++i)
    if (frames[i - 1]!.jumps) arrivals.add(frames[i]!);
  const merged = [
    ...frames,
    ...[...new Set(seconds)].filter((second) => !known.has(second)).map((
      second,
    ) => read(second, false)),
  ].sort((one, other) => one.time - other.time);
  // The right limit owns the cut. Two limits can share their clock.
  if (arrivals.size)
    for (let i = 0; i + 1 < merged.length; ++i) {
      const frame = merged[i]!;
      const jumps = arrivals.has(merged[i + 1]!);
      if (frame.jumps !== jumps) merged[i] = { ...frame, jumps };
    }
  return merged;
}
