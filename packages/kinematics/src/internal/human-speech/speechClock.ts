import type { ISpokenLine } from "./ISpokenLine";

/** The film second of any frame of a placed line. */
export function speechClock(
  { speech: { fps, ranges }, start }: Pick<ISpokenLine, "speech" | "start">,
): (frame: number) => number {
  const opening: number = ranges[0]!.startFrame;
  return (frame) => start + (frame - opening) / fps;
}
