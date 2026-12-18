import type { IAutoMovieModelAnchor } from "@automovie/interface";

import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import { EQUINE_SADDLE_BEHIND } from "./EQUINE_SADDLE_BEHIND";

/**
 * A place in the model's axes from the barrel's axis under the saddle's middle,
 * metres. The saddle's middle stands `EQUINE_SADDLE_BEHIND` behind the end of
 * the trunk, where the shoulder joints are, and `z` runs ahead of it. Its frame
 * stands as the model does.
 */
export function placeEquineAxis(
  offset: NonNullable<IAutoMovieModelAnchor["offset"]> = {},
): IAutoMovieModelAnchor {
  return {
    part: "trunk",
    align: { y: "max" },
    ...UPRIGHT,
    offset: {
      ...offset,
      z: sumArchetypeTerms([1, offset.z ?? 0], [-EQUINE_SADDLE_BEHIND]),
    },
  };
}
