import type { IAutoMovieHumanArmPiece } from "@automovie/interface";
import { humanDeltoidSpanPiece } from "../deltoid-span/humanDeltoidSpanPiece";
import { humanElbowSpanPiece } from "../elbow-span/humanElbowSpanPiece";
import { humanForearmBellyPiece } from "../forearm-belly/humanForearmBellyPiece";
import { humanUpperArmCompartmentsPiece } from "../upper-arm-compartments/humanUpperArmCompartmentsPiece";
import { humanWristSpanPiece } from "../../hand/wrist-span/humanWristSpanPiece";

/**
 * Every span, proximal to distal.
 *
 * @param input The fixed inputs.
 */
export function humanArmPiecesBuild(
  input: IAutoMovieHumanArmPiece.IInputs,
): IAutoMovieHumanArmPiece[] {
  return [
    humanDeltoidSpanPiece(input),
    humanUpperArmCompartmentsPiece(input),
    humanElbowSpanPiece(input),
    humanForearmBellyPiece(input),
    humanWristSpanPiece(input),
  ];
}
