import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import type { HumanLimbTape } from "./HumanLimbTape";
import type { IHumanDigitForm } from "./IHumanDigitForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { drawHumanNail } from "./drawHumanNail";
import { drawHumanTube } from "./drawHumanTube";
import { layHumanDigit } from "./layHumanDigit";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";

/** Points of a sketch, the distance of the sketches and the finest cell of the skin, in millimetres. */
const POINTS: number = 24;
const STEP: number = 4;
const DETAIL: number = 2.8;

/**
 * Draw a digit of one person round its bones, and its nail.
 *
 * @param joints Joints of the person, in millimetres: left, up and forward.
 * @param back Way out of the back of the hand or the foot.
 */
export function drawHumanDigit(
  form: IHumanDigitForm, joints: Readonly<Record<string, AutoMovieVector3Tuple>>, back: AutoMovieVector3Tuple,
  body: Pick<IAutoMovieHumanBodyMeasures, HumanLimbTape>,
): { readonly skin: AutoMovieGeometryLoftAssembly.ISketch; readonly nail: AutoMovieGeometryLoftAssembly.ISketch } {
  const tube: IHumanLimbTube = prepareHumanLimbTube(form.skin, ...layHumanDigit(form, joints, back), body);
  return {
    skin: drawHumanTube(tube, Array.from({ length: POINTS }, (_, i) => 360 * i / POINTS), STEP, DETAIL),
    nail: drawHumanNail(form, tube),
  };
}
