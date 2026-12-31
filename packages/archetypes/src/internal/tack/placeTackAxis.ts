import type { IAutoMovieModelAnchor } from "@automovie/interface";

import { MEASURE } from "../authored-measures/MEASURE";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import type { ITackForm } from "./ITackForm";

/**
 * A place in the model's axes from the barrel's axis under the saddle's middle,
 * metres. The saddle's middle stands `saddleBehind` behind the end of
 * the trunk, where the shoulder joints are, and `z` runs ahead of it. Its frame
 * stands as the model does.
 */
export function placeTackAxis(
  saddleBehind: number,
  offset: NonNullable<ITackForm.Bound<IAutoMovieModelAnchor>["offset"]> = {},
): ITackForm.Bound<IAutoMovieModelAnchor> {
  return {
    part: "trunk",
    align: { y: "max" },
    ...UPRIGHT,
    offset: {
      ...offset,
      z: MEASURE.less(offset.z ?? 0, saddleBehind),
    },
  };
}
