import type {
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
} from "@automovie/interface";

/** A train's poses on one clock, read together in consist order. */
export interface IRailConsist<
  Link extends string,
> extends Pick<IAutoMovieMotionEntityPlan<Link>, "start" | "end" | "instants"> {
  /** The cars, ordered exactly as in the call to `train`. */
  entities: readonly IAutoMovieEntity<Link>[];

  /** The cars' poses at a film second, with endpoint poses held outside. */
  at(t: number): IAutoMovieMotionPose<Link>[];
}
