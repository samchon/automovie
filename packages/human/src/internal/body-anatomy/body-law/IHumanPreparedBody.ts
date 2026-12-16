import type {
  IAutoMovieHumanBodyPreparation,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

/** A pre-existing public preparation with its caller-supplied parameters. */
export interface IHumanPreparedBody {
  readonly type: "prepared";
  readonly params: IAutoMovieHumanParameters;
  readonly prepared: IAutoMovieHumanBodyPreparation.IOutput;
}
