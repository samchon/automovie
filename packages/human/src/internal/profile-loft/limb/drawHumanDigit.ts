import { type AutoMovieGeometryLoftAssembly, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanDigitForm } from "./IHumanDigitForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { drawHumanNail } from "./drawHumanNail";
import { drawHumanTube } from "./drawHumanTube";
import { sinkHumanLimb } from "./sinkHumanLimb";

/** Points of a sketch, the distance of the sketches and the finest cell of the skin, in millimetres. */
const POINTS: number = 24;
const STEP: number = 4;
const DETAIL: number = 2.8;

/**
 * Draw a digit of one person round its bones, and its nail. Its root dives into
 * the hand or the foot. The two skins cross there at an angle, so their join
 * rounds the web.
 *
 * @param tube Skin of the digit.
 */
export function drawHumanDigit(
  form: IHumanDigitForm, tube: IHumanLimbTube,
): { readonly skin: AutoMovieGeometryLoftAssembly.ISketch; readonly nail: AutoMovieGeometryLoftAssembly.ISketch } {
  const lay = (place: number, turn: number): AutoMovieVector3Tuple => {
    const bare: AutoMovieVector3Tuple = tube.at(place, turn);
    return V.add(bare, V.scale(tube.bearing(bare, place).out, -sinkHumanLimb(tube, place, turn)));
  };
  return {
    skin: drawHumanTube(tube, Array.from({ length: POINTS }, (_, i) => 360 * i / POINTS), STEP, DETAIL, lay),
    nail: drawHumanNail(form, tube),
  };
}
