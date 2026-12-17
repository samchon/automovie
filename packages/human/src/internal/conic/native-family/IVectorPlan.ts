import type { IAutoMovieHumanConicSection } from "@automovie/interface";

import type { humanConicSectionPrepare } from "../conic-section/humanConicSectionPrepare";

/** Material layout shared by the knot columns of this invocation only. */
export interface IVectorPlan {
  layout: IAutoMovieHumanConicSection.ILayout;
  units?: IAutoMovieHumanConicSection.Unit[];
  resolve?: ReturnType<typeof humanConicSectionPrepare>;
  offsets?: IAutoMovieHumanConicSection.IOffsetsResult;
  dependents?: number[];
}
