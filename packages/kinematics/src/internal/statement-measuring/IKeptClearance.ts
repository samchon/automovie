import type { AutoMoviePhysicsClearance } from "@automovie/physics";

/** One search owns the packed inputs and witnesses of its last kept distance query. */
export interface IKeptClearance {
  /** Empty before the first query and after a refusal or warning. */
  last: {
    readonly read: AutoMoviePhysicsClearance.Reader;
    readonly places: Float64Array;
    readonly near: number | null;
    readonly selection: readonly number[];
    readonly result: ReturnType<AutoMoviePhysicsClearance.Reader>;
  } | null;
}
