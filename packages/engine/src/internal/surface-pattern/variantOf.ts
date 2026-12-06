import type { IAutoMovieSurfacePattern } from "@automovie/interface";

import { seededValue } from "../numeric-seeds/seedMixing/seededValue";
import { hashOf } from "./hashOf";
import { VARIANT_DOMAIN } from "./VARIANT_DOMAIN";

/*
 * The seeded variant index of one occurrence id, in `[0, variants)`.
 */
export function variantOf(pattern: IAutoMovieSurfacePattern, id: string): number {
  return Math.min(
    pattern.variants - 1,
    Math.floor(
      seededValue(
        pattern.seed,
        hashOf(id),
        VARIANT_DOMAIN,
      ) * pattern.variants,
    ),
  );
}
