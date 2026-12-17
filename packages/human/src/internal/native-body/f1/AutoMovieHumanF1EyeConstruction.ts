import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionNode,
  IAutoMovieSolidSurface,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";

import type { IHumanConstructionPhaseTimer } from "../../construction-cache/IHumanConstructionPhaseTimer";
import type { IHumanEyeConstructionParams } from "../../head/eye-construction/IHumanEyeConstructionParams";
import type { IHumanEyeGlobeParams } from "../../head/eye-construction/IHumanEyeGlobeParams";
import type { IHumanEyePlacement } from "../../head/eye-construction/IHumanEyePlacement";
import { buildHumanEyeGlobes } from "../../head/eye-construction/buildHumanEyeGlobes";
import { cutHumanEyeOrbit } from "../../head/eye-construction/cutHumanEyeOrbit";
import { readHumanEyeChamberLandmarks } from "../../head/eye-construction/readHumanEyeChamberLandmarks";

/**
 * Orbital pocket cuts and independent eye globes delegating to the general
 * eye builders using the current generation’s geometry.
 */
export namespace AutoMovieHumanF1EyeConstruction {
  /**
   * Open the palpebral fissures in the head wall and carve recessed orbital
   * pockets grown from the seated globe by `params.conjunctivalGapMm`.
   */
  export function cut(
    placed: IHumanEyePlacement,
    host: IAutoMovieConstructionNode,
    hostFace: string,
    sources: Map<string, IAutoMovieViewPart>,
    params: IHumanEyeConstructionParams,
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
    placed: Pick<IHumanEyePlacement, "frames">,
    params: IHumanEyeGlobeParams,
  ): IAutoMovieViewPart[] {
    return buildHumanEyeGlobes(placed, params);
  }

  /** Positive-side corneal apex and chamber datum in the assembly frame, mm. */
  export function chamberLandmarks(
    placed: Pick<IHumanEyePlacement, "frames">,
    params: IHumanEyeConstructionParams,
  ): readonly [apex: AutoMovieVector3Tuple, lens: AutoMovieVector3Tuple] {
    return readHumanEyeChamberLandmarks(placed, params);
  }
}
