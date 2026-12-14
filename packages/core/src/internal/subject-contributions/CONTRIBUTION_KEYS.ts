import type { IAutoMovieSubjectContribution } from "@automovie/interface";

import { CONTRIBUTION_FIELDS } from "./CONTRIBUTION_FIELDS";

/*
 * The fields of CONTRIBUTION_FIELDS, in the order they are merged.
 */
export const CONTRIBUTION_KEYS: readonly (keyof IAutoMovieSubjectContribution)[] =
  Object.keys(CONTRIBUTION_FIELDS) as (keyof IAutoMovieSubjectContribution)[];
