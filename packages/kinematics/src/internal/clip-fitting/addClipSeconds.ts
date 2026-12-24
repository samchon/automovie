import type { ClipFrameReader } from "./ClipFrameReader";
import type { IClipFrame } from "./IClipFrame";

/** The samples of a recording with further seconds among them. One that is there stays alone. */
export function addClipSeconds(
  read: ClipFrameReader,
  frames: readonly IClipFrame[],
  seconds: readonly number[],
): readonly IClipFrame[] {
  const known: ReadonlySet<number> = new Set(frames.map(({ time }) => time));
  return [
    ...frames,
    ...[...new Set(seconds)].filter((second) => !known.has(second)).map((
      second,
    ) => read(second, false)),
  ].sort((one, other) => one.time - other.time);
}
