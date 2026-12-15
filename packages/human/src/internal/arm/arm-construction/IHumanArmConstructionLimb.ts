import type {
  IAutoMovieHumanArmConstruction,
  IAutoMovieHumanNailWindow,
  IAutoMovieHumanSurfacePole,
  IAutoMovieLoftChain,
} from "@automovie/interface";

import "../../../generation/hand/palm/AutoMovieHumanHandEvents";
import "../../../generation/hand/palm/AutoMovieHumanHandSide";

/**
 * One side's chains, poles and bone landmarks.
 */
export interface IHumanArmConstructionLimb {
  /**
   * The arm's, palm's and digits' chains.
   */
  chains: IAutoMovieLoftChain[];

  /**
   * The digits' poles.
   */
  poles: IAutoMovieHumanSurfacePole[];

  /**
   * The digits' nail plates.
   */
  nails: IAutoMovieHumanNailWindow[];

  /**
   * The bone landmarks.
   */
  bones: IAutoMovieHumanArmConstruction.IBones;
}
