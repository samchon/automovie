import type {
  IAutoMovieResolvedFrame,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** The step of a cycle from one pass to the next. */
export interface ICycleShift {
  /** The frame in whose axes it is stated, without its offset. */
  readonly root: IAutoMovieResolvedFrame;

  /** Moves an offset from `root` as far as this pass is moved. */
  readonly move: (
    pass: number,
    offset: IAutoMovieRigidTransform,
  ) => IAutoMovieRigidTransform;
}
