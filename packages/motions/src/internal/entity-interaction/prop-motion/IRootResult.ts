import type { AutoMovieCorePhysicalProp } from "@automovie/core";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionProp,
  IAutoMovieResult,
} from "@automovie/interface";

/** A bound root motion with its preparation findings. */
export type IRootResult<
  Link extends string,
  Cause extends string = AutoMovieCorePhysicalProp.RefusalKind,
> = IAutoMovieResult<
  IAutoMovieMotionEntityPlan<Link> | null,
  IAutoMovieMotionProp.IError<Cause>
>;
