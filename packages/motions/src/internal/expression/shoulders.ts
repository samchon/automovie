import type { AutoMovieBodySide } from "@automovie/interface";

import type { IShown } from "./IShown";

/** Degrees by which the shoulders are raised and brought ahead, negative down and back. The arms go along. */
export function shoulders(
  { up = 0, ahead = 0 }: { readonly up?: number; readonly ahead?: number },
  sides: readonly AutoMovieBodySide[] = ["left", "right"],
): IShown {
  return Object.fromEntries(
    sides.flatMap((side) => [
      [`${side}Shoulder.abduction`, up],
      [`${side}Shoulder.flexion`, ahead],
    ]),
  );
}
