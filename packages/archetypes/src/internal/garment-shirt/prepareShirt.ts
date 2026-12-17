import { AutoMovieCoreGarmentSeams } from "@automovie/core";
import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";

import type { AutoMovieArchetypeShirt as Shirt } from "../../garment/AutoMovieArchetypeShirt";
import { draftShirt } from "./draftShirt";
import { prepareShirtPose } from "./prepareShirtPose";

/** Keep one correspondence for every pose of this cut. */
export function prepareShirt(
  p: Shirt.IParams,
  arms: Shirt.IPose,
): IAutoMovieResult<Shirt.IPrepared, IAutoMovieError, null> {
  const draft = draftShirt(p);
  if (!draft.success) return draft;
  const sewn = AutoMovieCoreGarmentSeams.compile(
    draft.value.pattern,
    draft.value.seams,
    p.density,
  );
  if (!sewn.success) return sewn;
  const pose: Shirt.IPrepared["pose"] = prepareShirtPose(
    p,
    draft.value,
    sewn.value,
  );
  const placed = pose(arms);
  if (!placed.success) return placed;
  const { pattern, seams, closures } = draft.value;
  return {
    success: true,
    value: {
      pattern,
      seams,
      closures,
      topology: sewn.value,
      positions: placed.value,
      pose,
    },
  };
}
