import type { IClipFrame } from "./IClipFrame";
import type { IClipLink } from "./IClipLink";
import type { IClipNumber } from "./IClipNumber";
import { readClipFrame } from "./readClipFrame";

/** The samples of a recording with further seconds among them. One that is there stays alone. */
export function addClipSeconds(
  links: readonly IClipLink[],
  numbers: readonly IClipNumber[],
  frames: readonly IClipFrame[],
  seconds: readonly number[],
): readonly IClipFrame[] {
  const known: ReadonlySet<number> = new Set(frames.map(({ time }) => time));
  return [
    ...frames,
    ...[...new Set(seconds)].filter((second) => !known.has(second)).map((
      second,
    ) => readClipFrame(links, numbers, second, false)),
  ].sort((one, other) => one.time - other.time);
}
