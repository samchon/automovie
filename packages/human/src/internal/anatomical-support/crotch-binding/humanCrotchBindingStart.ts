import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBindingPlane,
} from "@automovie/interface";

import { humanSkinStepSlide } from "../skin-step/humanSkinStepSlide";
import { HUMAN_CROTCH_BINDING_CROTCH } from "./HUMAN_CROTCH_BINDING_CROTCH";
import { HUMAN_CROTCH_BINDING_CROTCH_RAMP } from "./HUMAN_CROTCH_BINDING_CROTCH_RAMP";

/**
 * A thigh's release before it is placed: a plane `CROTCH` depths down the
 * thigh.
 *
 * @param hip The hip's centre, metres.
 * @param along The thigh's unit direction.
 * @param reach The skin depth the hip's cut is sized by, metres.
 * @returns The release's plane at its least half.
 */
export function humanCrotchBindingStart(
  hip: AutoMovieVector3Tuple,
  along: AutoMovieVector3Tuple,
  reach: number,
): IAutoMovieHumanBindingPlane {
  return {
    at: AutoMovieEngineSolidVector.add(
      hip,
      AutoMovieEngineSolidVector.scale(
        along,
        HUMAN_CROTCH_BINDING_CROTCH * reach,
      ),
    ),
    normal: along,
    half: HUMAN_CROTCH_BINDING_CROTCH_RAMP * reach,
    step: humanSkinStepSlide,
  };
}
