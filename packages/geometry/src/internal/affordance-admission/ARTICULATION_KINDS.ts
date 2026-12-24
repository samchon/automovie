import type { IAutoMovieAffordance } from "@automovie/interface";

import { JOINT_TRAITS } from "./JOINT_TRAITS";

/** The kinds whose travel moves parts and carried affordances. */
export const ARTICULATION_KINDS: readonly IAutoMovieAffordance["kind"][] =
  Object.keys(JOINT_TRAITS) as (keyof typeof JOINT_TRAITS)[];
