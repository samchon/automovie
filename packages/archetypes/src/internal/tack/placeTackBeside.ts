import type { IAutoMovieModelAnchor } from "@automovie/interface";

import { MEASURE } from "../authored-measures/MEASURE";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import type { ITackForm } from "./ITackForm";

/**
 * The place a line from `from`, straight out to the equid's left or right, ends
 * at the plane that stands `out` metres beyond the barrel's widest point. Its
 * frame stands as the model does.
 *
 * @param from Where the line starts, which gives the place's height and
 *   position along the body.
 * @param sign The sign of `X` on the side: `1` for the equid's left, `-1` for
 *   its right.
 * @param out Metres beyond the barrel's widest point.
 */
export function placeTackBeside(
  from: ITackForm.Bound<IAutoMovieModelAnchor>,
  sign: number,
  out: ITackForm.Bound<number> = 0,
): ITackForm.Bound<IAutoMovieModelAnchor> {
  const toward = { x: sign, y: 0, z: 0 };
  return {
    part: null,
    cast: {
      from,
      toward,
      stop: {
        plane: {
          part: "trunk",
          align: { x: sign > 0 ? "max" : "min" },
          axes: "model",
          offset: { x: MEASURE.times(sign, out) },
          facing: { out: toward, along: { x: 0, y: 1, z: 0 } },
        },
      },
    },
    ...UPRIGHT,
  };
}
