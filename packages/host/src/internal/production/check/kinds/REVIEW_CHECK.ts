import type { IAutoMovieProductionCheckReview } from "@automovie/interface";

import type { AutoMovieHostProduction } from "../../../../production/AutoMovieHostProduction";
import { inspectProductionCheckReview } from "../inspectProductionCheckReview";

/** Judges a film by the observations that a person recorded. */
export const REVIEW_CHECK: AutoMovieHostProduction.ICheckKind<IAutoMovieProductionCheckReview> =
  {
    kind: "review",
    read: (check, context) =>
      inspectProductionCheckReview(check, context.root, context.hashFile),
  };
