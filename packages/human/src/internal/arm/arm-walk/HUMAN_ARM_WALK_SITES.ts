import type { IAutoMovieHumanReferenceOutlineTypes } from "@automovie/interface";

import { HUMAN_REFERENCE_OUTLINES_PALM } from "../../body-anatomy/reference-outlines/HUMAN_REFERENCE_OUTLINES_PALM";

/**
 * The published sites, from the shoulder to the knuckles; a caller may give
 * fewer while a law is owed.
 */
export const HUMAN_ARM_WALK_SITES: readonly string[] = [
  "deltoid",
  "biceps",
  "elbow",
  "forearm",
  "wrist",
  ...HUMAN_REFERENCE_OUTLINES_PALM.rows.map(
    (row: IAutoMovieHumanReferenceOutlineTypes.IRow): string => `palm ${row.share}`,
  ),
  "crease",
  "knuckles",
];
