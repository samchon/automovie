import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

/** One bound that a plan leaves out, because others exclude it. */
export interface IGivenBound {
  /** Number of the duration that asks for it, and -1 for the floor under one moment. */
  readonly duration: number;

  /** Number of the moment from which it counts. */
  readonly from: number;

  /** Number of the moment to which it counts. */
  readonly to: number;

  /** Which side of the duration is left out, `null` for both. */
  readonly side: "least" | "most" | null;

  /** What excludes it. */
  readonly finding: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>;
}
