import type { IAutoMovieCompilerNode } from "../compiler";
import type { IAutoMovieHumanParameters } from "./parameters/IAutoMovieHumanParameters";
import type { IAutoMovieHumanSurveyPrior } from "./parameters/IAutoMovieHumanSurveyPrior";

/** Shared identity for the polygon figure, fitted garments and detailed skin. */
export interface IAutoMovieHumanInput extends IAutoMovieCompilerNode {
  readonly type: "human";
  readonly parameters: IAutoMovieHumanParameters;
  /** Omission requests observed measurements only. Refuse missing required data. */
  readonly prior?: IAutoMovieHumanSurveyPrior;
}
