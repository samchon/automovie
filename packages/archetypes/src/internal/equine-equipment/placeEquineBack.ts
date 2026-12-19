import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelAnchor } from "@automovie/interface";

import { DIFFERENCE } from "../model-laws/DIFFERENCE";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import { EQUINE_SADDLE_BEHIND } from "./EQUINE_SADDLE_BEHIND";

/**
 * A place in the model's axes from the top of the back over the saddle's
 * middle, metres. The back is where a line straight up from the barrel's axis
 * leaves the trunk, `z` runs ahead of the saddle's middle, and the frame stands
 * as the model does.
 */
export function placeEquineBack(
  offset: NonNullable<IAutoMovieModelAnchor["offset"]> = {},
): IAutoMovieModelAnchor {
  return {
    part: "trunk",
    cast: {
      from: { part: "trunk", align: { y: "max" } },
      toward: { x: 0, y: 1, z: 0 },
      stop: "exit",
    },
    ...UPRIGHT,
    offset: {
      ...offset,
      z: AutoMovieCoreModelCompiler.derive(DIFFERENCE, {
        a: offset.z ?? 0,
        b: EQUINE_SADDLE_BEHIND,
      }),
    },
  };
}
