import type {
  AutoMovieResolvedNumbers,
  IAutoMovieResolvedFrame,
  IAutoMovieStagingBound,
} from "@automovie/interface";

import type { IMeasureBounds } from "./IMeasureBounds";

/**
 * A predicate with everything that it names already found.
 *
 * A negation stands in the leaves alone: `holds` is false where the leaf is asked to be
 * false. So a leaf that is not known stays unknown under a negation too.
 */
export type IMeasurePredicate =
  | {
      readonly type: "within";
      /** Number of the measure in the statement. */
      readonly measure: number;
      readonly bounds: IMeasureBounds;
      /** The same bounds as they were declared, by which two questions are told to be one. */
      readonly stated: AutoMovieResolvedNumbers<IAutoMovieStagingBound>;
      /** The stated tolerance, or `null` where that of the staging counts. */
      readonly tolerance: number | null;
      readonly holds: boolean;
    }
  | { readonly type: "active"; readonly statement: number; readonly holds: boolean }
  | { readonly type: "after"; readonly moment: number; readonly holds: boolean }
  | { readonly type: "taken"; readonly frame: IAutoMovieResolvedFrame; readonly holds: boolean }
  | { readonly type: "all" | "any"; readonly of: readonly IMeasurePredicate[] };
