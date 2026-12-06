import type {
  IAutoMovieResolvedBones,
  IAutoMovieTransform,
} from "@automovie/interface";

/** One sampled root transform, compression and bone array packed into a typed display row. */
export interface IPackedSample {
  readonly root: IAutoMovieTransform | null;
  readonly compression: number;
  readonly bones: IAutoMovieResolvedBones;
}
