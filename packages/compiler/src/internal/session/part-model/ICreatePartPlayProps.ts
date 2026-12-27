import type { IAutoMovieGeometryPartCompiled } from "@automovie/geometry";
import type {
  IAutoMovieError,
  IAutoMoviePartClearance,
  IAutoMoviePartPlay,
  IAutoMoviePartPoseRequest,
  IAutoMoviePartUndecided,
  IAutoMovieResult,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

/** Inputs used to construct one prepared `IAutoMoviePartPlay` handle. */
export interface ICreatePartPlayProps {
  readonly revision: number;
  readonly duration: number;
  readonly motion: IAutoMovieStagedMotion;
  readonly targetBody: string;
  readonly targetCompiled: IAutoMovieGeometryPartCompiled;
  readonly request: IAutoMoviePartPoseRequest;
  readonly attachmentMetadata?: ReadonlyMap<
    string,
    { readonly support: string; readonly base: string }
  >;

  /** Prove how near bodies of the motion come to an opening. */
  readonly checkClearance: (
    input: IAutoMoviePartPlay.IClearanceInput,
  ) => IAutoMovieResult<
    IAutoMoviePartClearance,
    IAutoMovieError,
    IAutoMoviePartUndecided | null
  >;
}
