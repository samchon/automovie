import type { IAutoMovieModelAnchor } from "@automovie/interface";

import { UPRIGHT } from "../vehicle-structures/UPRIGHT";

/**
 * A place in the model's axes from the barrel's axis under the saddle's middle,
 * metres. The saddle's middle stands `saddleBehind` behind the end of
 * the trunk, where the shoulder joints are, and `z` runs ahead of it. Its frame
 * stands as the model does.
 */
export function placeEquineAxis(
  saddleBehind: number,
  offset: NonNullable<IAutoMovieModelAnchor["offset"]> = {},
): IAutoMovieModelAnchor {
  return {
    part: "trunk",
    align: { y: "max" },
    ...UPRIGHT,
    offset: {
      ...offset,
      z: (offset.z ?? 0) - saddleBehind,
    },
  };
}
