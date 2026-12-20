import type {
  IAutoMovieAffordance,
  IAutoMovieModel,
  IAutoMovieModelPoseSample,
  IAutoMovieModelPublication,
  IAutoMovieTransform,
} from "@automovie/interface";

/** One published scene, with collision geometry bound at rest before posing. */
export interface IArchetypeCaptureMember {
  /** First path segment under the set. */
  readonly name: string;
  readonly scene: IAutoMovieModel;
  readonly publication?: IAutoMovieModelPublication;
  readonly pose?: IAutoMovieModelPoseSample;
  readonly affordances: readonly IAutoMovieAffordance[];
  readonly placement?: IAutoMovieTransform | undefined;
}
