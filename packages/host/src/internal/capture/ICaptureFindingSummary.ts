import type { IAutoMovieCaptureFindingDiff } from "@automovie/interface";

/** Finding fields printed by the production command. */
export type ICaptureFindingSummary =
    | IAutoMovieCaptureFindingDiff.IOmitted
    | (Pick<IAutoMovieCaptureFindingDiff.ICompared, "success" | "outcome"> & {
        entries: readonly (Pick<
          IAutoMovieCaptureFindingDiff.IIdentity,
          "category" | "check" | "code" | "key" | "scope"
        > &
          (
            | { state: "fixed" | "new" }
            | { state: "carried"; change: "worse" | "better" | "same" }
            | { state: "unmatched"; cause: IAutoMovieCaptureFindingDiff.Cause }
          ))[];
      });
