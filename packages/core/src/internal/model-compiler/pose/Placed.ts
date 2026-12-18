import type {
  IAutoMovieArchetypeError,
  IAutoMovieResult,
  IAutoMovieTransform,
} from "@automovie/interface";

/** The links by place, or the finding on the joint values. */
export type Placed = IAutoMovieResult<
  readonly (IAutoMovieTransform | undefined)[],
  IAutoMovieArchetypeError,
  null
>;
