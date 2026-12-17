import type { IAutoMovieSurfacePattern } from "@automovie/interface";

import { hashFnv1a32 } from "../counter-random/hashFnv1a32";
import { seededValue } from "../numeric-seeds/seedMixing/seededValue";
import { VARIANT_DOMAIN } from "./VARIANT_DOMAIN";

/*
 * The seeded variant index of one occurrence id, in `[0, variants)`.
 */
export function variantOf(
  pattern: IAutoMovieSurfacePattern,
  id: string,
): number {
  return Math.min(
    pattern.variants - 1,
    Math.floor(
      seededValue(
        pattern.seed,
        hashFnv1a32(id),
        VARIANT_DOMAIN,
      ) * pattern.variants,
    ),
  );
}
