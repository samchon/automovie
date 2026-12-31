import type { IClipEnd } from "./IClipEnd";
import type { IClipFrame } from "./IClipFrame";
import type { ILaidEnd } from "./ILaidEnd";
import { findClipNeighbours } from "./findClipNeighbours";
import { measureClipRate } from "./measureClipRate";

/** Read the ends at every sample, and take their velocities from the samples beside each one. */
export function layClipEnds(
  ends: readonly IClipEnd[],
  frames: readonly IClipFrame[],
  repeats: boolean,
): readonly ILaidEnd[] {
  return ends.map((end) => {
    const rows: readonly Float64Array[] = frames.map(end.place);
    return {
      end,
      rows,
      rates: frames.map((_, index) =>
        measureClipRate((at) => rows[at]!, 3, findClipNeighbours(frames, index, repeats))),
    };
  });
}
