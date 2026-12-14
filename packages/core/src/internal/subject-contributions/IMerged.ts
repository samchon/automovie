import type { IAutoMovieSubjectContribution } from "@automovie/interface";

/*
 * The merged contribution under construction, each field a fresh array.
 */
export type IMerged = {
  [K in keyof IAutoMovieSubjectContribution]?: NonNullable<
    IAutoMovieSubjectContribution[K]
  >[number][];
};
