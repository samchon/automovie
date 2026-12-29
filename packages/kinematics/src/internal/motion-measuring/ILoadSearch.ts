import type { IMeasureContext } from "./IMeasureContext";
import type { prepareBearingMeasure } from "./prepareBearingMeasure";

/** Work shared by load readings and bound searches on one immutable motion. */
export interface ILoadSearch {
  context?: IMeasureContext;
  measure?: ReturnType<typeof prepareBearingMeasure>;

  /** Last interval proved constant for each requested relation. */
  standing?: Map<number, { readonly start: number; readonly end: number; readonly size: number }>;
}
