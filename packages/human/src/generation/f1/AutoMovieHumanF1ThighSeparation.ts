import type { IAutoMovieViewPart } from "@automovie/interface";

import type { IHumanThighSeparationParams } from "../../internal/trunk-connections/thigh-separation/IHumanThighSeparationParams";
import { separateHumanThighSections } from "../../internal/trunk-connections/thigh-separation/separateHumanThighSections";
import { HUMAN_F1_THIGH_SEPARATION_PARAMS } from "./HUMAN_F1_THIGH_SEPARATION_PARAMS";

/**
 * Bilateral proximal thigh section separation delegating to the general
 * parameterized builder with the F1 specimen preset as default.
 */
export namespace AutoMovieHumanF1ThighSeparation {
  /** Translate conic control sections in-plane without moving the leg courses. */
  export function separate(
    left: IAutoMovieViewPart,
    right: IAutoMovieViewPart,
    knee: number,
    params: IHumanThighSeparationParams = HUMAN_F1_THIGH_SEPARATION_PARAMS,
  ): [IAutoMovieViewPart, IAutoMovieViewPart] {
    return separateHumanThighSections(left, right, knee, params);
  }
}
