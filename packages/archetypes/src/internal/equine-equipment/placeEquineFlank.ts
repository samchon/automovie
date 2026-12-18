import type { IAutoMovieModelAnchor } from "@automovie/interface";

import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import { EQUINE_SADDLE_BEHIND } from "./EQUINE_SADDLE_BEHIND";

/**
 * A place in the model's axes from the barrel's widest point on one side, at
 * the height of its axis under the saddle's middle, metres. Its frame stands as
 * the model does.
 *
 * @param sign The sign of `X` on the side: `1` for the equid's left, `-1` for
 *   its right.
 * @param offset The shift in the model's axes; `z` runs ahead of the saddle's
 *   middle.
 */
export function placeEquineFlank(
  sign: number,
  offset: NonNullable<IAutoMovieModelAnchor["offset"]> = {},
): IAutoMovieModelAnchor {
  return {
    part: "trunk",
    align: { x: sign > 0 ? "max" : "min", y: "max" },
    ...UPRIGHT,
    offset: {
      ...offset,
      z: sumArchetypeTerms([1, offset.z ?? 0], [-EQUINE_SADDLE_BEHIND]),
    },
  };
}
