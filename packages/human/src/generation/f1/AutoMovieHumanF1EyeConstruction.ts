import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionNode,
  IAutoMovieHumanF1,
  IAutoMovieSolidSurface,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { HUMAN_F1_EYE_PARAMS } from "../../internal/head/HUMAN_F1_EYE_PARAMS";
import type { IHumanEyeConstructionParams } from "../../internal/head/eye-construction/IHumanEyeConstructionParams";
import { buildHumanEyeGlobes } from "../../internal/head/eye-construction/buildHumanEyeGlobes";
import { cutHumanEyeOrbit } from "../../internal/head/eye-construction/cutHumanEyeOrbit";
import { readHumanEyeChamberLandmarks } from "../../internal/head/eye-construction/readHumanEyeChamberLandmarks";
import type { IHumanConstructionPhaseTimer } from "../anatomy/IHumanConstructionPhaseTimer";

/**
 * Orbital pocket cuts and independent eye globes delegating to the general
 * parameterized eye-construction builders with the F1 specimen preset as the
 * default argument.
 */
export namespace AutoMovieHumanF1EyeConstruction {
  /**
   * Open the palpebral fissures in the head wall and carve recessed orbital
   * pockets grown from the seated globe by `params.conjunctivalGapMm`.
   */
  export function cut(
    placed: IAutoMovieHumanF1.IAssembly,
    host: IAutoMovieConstructionNode,
    hostFace: string,
    sources: Map<string, IAutoMovieViewPart>,
    params: IHumanEyeConstructionParams = HUMAN_F1_EYE_PARAMS,
    hostSurface?: IAutoMovieSolidSurface,
    lofts?: Map<IAutoMovieViewPart, IAutoMovieViewLoft.IResult>,
    phaseTimer?: IHumanConstructionPhaseTimer,
  ): IAutoMovieConstructionNode {
    return cutHumanEyeOrbit(
      placed,
      host,
      hostFace,
      sources,
      params,
      hostSurface,
      lofts,
      phaseTimer,
    );
  }

  /** Paired closed conic globe lofts seated in neutral gaze. */
  export function globes(
    placed: IAutoMovieHumanF1.IAssembly,
    params: IHumanEyeConstructionParams = HUMAN_F1_EYE_PARAMS,
  ): IAutoMovieViewPart[] {
    return buildHumanEyeGlobes(placed, params);
  }

  /** Positive-side corneal apex and chamber datum in the assembly frame, mm. */
  export function chamberLandmarks(
    placed: IAutoMovieHumanF1.IAssembly,
    params: IHumanEyeConstructionParams = HUMAN_F1_EYE_PARAMS,
  ): readonly [apex: AutoMovieVector3Tuple, lens: AutoMovieVector3Tuple] {
    return readHumanEyeChamberLandmarks(placed, params);
  }
}
