import type { IAutoMovieModelAnchor } from "@automovie/interface";

import { MEASURE } from "../authored-measures/MEASURE";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import type { ITackForm } from "./ITackForm";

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
export function placeTackFlank(
  saddleBehind: number,
  sign: number,
  offset: NonNullable<ITackForm.Bound<IAutoMovieModelAnchor>["offset"]> = {},
): ITackForm.Bound<IAutoMovieModelAnchor> {
  return {
    part: "trunk",
    align: { x: sign > 0 ? "max" : "min", y: "max" },
    ...UPRIGHT,
    offset: {
      ...offset,
      z: MEASURE.less(offset.z ?? 0, saddleBehind),
    },
  };
}
