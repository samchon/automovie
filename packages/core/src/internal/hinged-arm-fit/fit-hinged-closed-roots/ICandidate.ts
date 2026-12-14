import type {
  IAutoMovieHingedArmSwivel,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IScore as IFitHingedClosedRootsScore } from "./IScore";

export interface ICandidate extends IFitHingedClosedRootsScore {
  upper: IAutoMovieQuaternion;
  lower: IAutoMovieQuaternion;
  swivel: number;
  branch: number;
  stop: IAutoMovieHingedArmSwivel.IStop;
  shown: boolean;

  /**
   * A lower bound of the exact score: the exact score itself once measured.
   */
  least: number;
}
