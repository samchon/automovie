import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";

import type { IHumanDigitForm } from "./IHumanDigitForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { drawHumanNail } from "./drawHumanNail";
import { drawHumanTube } from "./drawHumanTube";
import { layHumanLimbOnTrunk } from "./layHumanLimbOnTrunk";

/** Points of a sketch, the distance of the sketches and the finest cell of the skin, in millimetres. */
const POINTS: number = 24;
const STEP: number = 4;
const DETAIL: number = 2.8;

/**
 * Draw a digit of one person round its bones, and its nail.
 *
 * @param tube Skin of the digit.
 * @param base Skin of the hand or the foot that the digit leaves.
 */
export function drawHumanDigit(
  form: IHumanDigitForm, tube: IHumanLimbTube, base: IHumanLimbTube,
): { readonly skin: AutoMovieGeometryLoftAssembly.ISketch; readonly nail: AutoMovieGeometryLoftAssembly.ISketch } {
  return {
    skin: drawHumanTube(tube, Array.from({ length: POINTS }, (_, i) => 360 * i / POINTS), STEP, DETAIL,
      (place, turn) => layHumanLimbOnTrunk(tube, base, place, turn)),
    nail: drawHumanNail(form, tube),
  };
}
