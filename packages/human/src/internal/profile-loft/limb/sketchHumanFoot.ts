import { type AutoMovieGeometryLoftAssembly, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { HUMAN_FOOT_FORM } from "./HUMAN_FOOT_FORM";
import { HUMAN_TOE_FORMS } from "./HUMAN_TOE_FORMS";
import type { HumanLimbTape } from "./HumanLimbTape";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { drawHumanDigit } from "./drawHumanDigit";
import { drawHumanTube } from "./drawHumanTube";
import { layHumanDigit } from "./layHumanDigit";
import { layHumanTrunkBesideLimbs } from "./layHumanTrunkBesideLimbs";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";

const UP: AutoMovieVector3Tuple = [0, 1, 0];

/**
 * The foot goes from the middle of the heel bone to the ball. That middle lies
 * under the ankle at this share of its height. ESTIMATE: read on one woman.
 */
const HEEL: number = 0.42;

/** Points of a sketch, the distance of the sketches and the finest cell of the skin, in millimetres. */
const POINTS: number = 36;
const STEP: number = 9;
const DETAIL: number = 5.6;

/**
 * Draw the left foot of one person: the foot from the heel to the ball and the
 * toes round their bones, standing on the floor.
 *
 * @param joints Joints of the person, in millimetres: left, up and forward.
 * @returns The foot and the toes with their nails by name.
 */
export function sketchHumanFoot(
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>, body: Pick<IAutoMovieHumanBodyMeasures, HumanLimbTape>,
): Readonly<Record<string, AutoMovieGeometryLoftAssembly.ISketch>> {
  const [ankle, ball, big, little]: AutoMovieVector3Tuple[] =
    ["leftFoot", "leftToe2Proximal", "leftHalluxProximal", "leftToe5Proximal"].map((name) => {
      const joint: AutoMovieVector3Tuple | undefined = joints[name];
      if (!joint) throw new RangeError(`Missing joint: ${name}`);
      return joint;
    });
  const heel: AutoMovieVector3Tuple = [ankle![0], HEEL * ankle![1], ankle![2]];
  const turns: number[] = Array.from({ length: POINTS }, (_, i) => 360 * i / POINTS);
  const foot: IHumanLimbTube = prepareHumanLimbTube(HUMAN_FOOT_FORM, [heel, ball!], UP, body, V.sub(big!, little!));
  const toes: IHumanLimbTube[] = [];
  const parts: Record<string, AutoMovieGeometryLoftAssembly.ISketch> = {};
  for (const [name, form] of Object.entries(HUMAN_TOE_FORMS)) {
    const tube: IHumanLimbTube = prepareHumanLimbTube(form.skin, ...layHumanDigit(form, { ...joints, leftCalcaneus: heel }, UP), body);
    const { skin, nail } = drawHumanDigit(form, tube, foot);
    toes.push(tube);
    parts[name] = skin;
    parts[`${name}Nail`] = nail;
  }
  // The foot passes onto the toes.
  return {
    foot: drawHumanTube(foot, turns, STEP, DETAIL, (place, turn) => layHumanTrunkBesideLimbs(foot, toes, place, turn)),
    ...parts,
  };
}
