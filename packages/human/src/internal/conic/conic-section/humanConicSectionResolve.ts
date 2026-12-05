import type { IAutoMovieHumanConicSection } from "@automovie/interface";

import { humanConicSectionPrepare } from "./humanConicSectionPrepare";

/** Resolve a field vector into its closed chain. */
export function humanConicSectionResolve(
  values: readonly number[],
  layout: IAutoMovieHumanConicSection.ILayout,
): IAutoMovieHumanConicSection.IChain {
  return humanConicSectionPrepare(layout)(values);
}
