import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

import type { ISwing } from "./ISwing";

/**
 * How far through its swing a foot is at a ratio of the walk: 0 while it is
 * planted, rising to 1 at the next plant.
 * Parameter windows: The foot's plants, in order.
 */
export function prepareSwingShare(
  windows: readonly AutoMovieEngineKeyframeSearch.IInterval[],
): (ratio: number) => number {
  const swings: ISwing[] = [];
  for (let k: number = 0; k + 1 < windows.length; ++k) {
    const start: number = windows[k]!.end;
    const end: number = windows[k + 1]!.start;
    swings.push({ start, end, length: end - start });
  }
  const swinging: (ratio: number) => ISwing | undefined =
    AutoMovieEngineKeyframeSearch.prepareFirstContaining(swings);
  return (ratio: number): number => {
    const swing: ISwing | undefined = swinging(ratio);
    return swing === undefined ? 0 : (ratio - swing.start) / swing.length;
  };
}
