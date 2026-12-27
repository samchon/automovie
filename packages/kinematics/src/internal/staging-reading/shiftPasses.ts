import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import type { ICycleShift } from "./ICycleShift";
import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { IReadingScope } from "./IReadingScope";
import { readCycleShift } from "./readCycleShift";
import { replaceOffset } from "./replaceOffset";
import { sameAxes } from "./sameAxes";
import { splitFrame } from "./splitFrame";

/**
 * Move the frames of a statement by the steps of the cycles around it. What moves is stated in the
 * same axes as the frame of the step: in the same link, in the world, on the same loose part, or in
 * the same frame that a rule makes, such as a place that a body has left or the middle of two.
 */
export function shiftPasses(
  reading: IReading,
  { scope }: IReadingEntry,
  frames: readonly IAutoMovieResolvedFrame[],
): readonly IAutoMovieResolvedFrame[] {
  let moved: readonly IAutoMovieResolvedFrame[] = frames;
  for (let at: IReadingScope | null = scope; at !== null; at = at.parent) {
    if (at.cycle === null) continue;
    const shift: ICycleShift | null = readCycleShift(reading, at.cycle);
    if (shift === null || at.pass === 0) continue;
    const pass: number = at.pass;
    const move = (frame: IAutoMovieResolvedFrame): IAutoMovieResolvedFrame => {
      const own: splitFrame.ISplit = splitFrame(frame);
      if (sameAxes(own.root, shift.root))
        return replaceOffset(frame, shift.move(pass, own.offset));
      return frame.type === "derived"
        ? { ...frame, of: frame.of.map(move) }
        : frame;
    };
    moved = moved.map(move);
  }
  return moved;
}
