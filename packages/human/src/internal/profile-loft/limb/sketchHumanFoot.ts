import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
} from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { noteHumanGirths } from "../noteHumanGirths";
import { HUMAN_FOOT_FORM } from "./HUMAN_FOOT_FORM";
import { HUMAN_TOE_FORMS } from "./HUMAN_TOE_FORMS";
import type { HumanLimbTape } from "./HumanLimbTape";
import type { IHumanDigitForm } from "./IHumanDigitForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { drawHumanDigit } from "./drawHumanDigit";
import { drawHumanTube } from "./drawHumanTube";
import { layHumanDigit } from "./layHumanDigit";
import { layHumanTrunkBesideLimbs } from "./layHumanTrunkBesideLimbs";
import { partHumanToes } from "./partHumanToes";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";
import { raiseHumanDigit } from "./raiseHumanDigit";

const UP: AutoMovieVector3Tuple = [0, 1, 0];

/**
 * Draw the left foot of one person: the foot from the heel to the ball and the
 * toes round their bones, standing on the floor.
 *
 * @param joints Joints of the person, in millimetres: left, up and forward.
 * @param ankle The leg with the band in which its skin and the foot's are one.
 * @param notes Takes what the foot does not reach.
 * @returns The skin of the foot, and the foot and the toes with their nails by name.
 */
export function sketchHumanFoot(
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>, body: Pick<IAutoMovieHumanBodyMeasures, HumanLimbTape>,
  ankle: IHumanLimbTube, notes: IAutoMovieConstructionDiagnostic[],
): { readonly sole: IHumanLimbTube; readonly parts: Readonly<Record<string, IHumanSkinSketch>> } {
  const [joint, ball, big, little]: AutoMovieVector3Tuple[] =
    ["leftFoot", "leftToe2Proximal", "leftHalluxProximal", "leftToe5Proximal"].map(
      (name) => {
        const at: AutoMovieVector3Tuple | undefined = joints[name];
        if (!at) throw new RangeError(`Missing joint: ${name}`);
        return at;
      },
    );
  const heel: AutoMovieVector3Tuple = [joint![0], HEEL * joint![1], joint![2]];
  const turns: number[] = Array.from(
    { length: POINTS },
    (_, i) => 360 * i / POINTS,
  );
  const foot: IHumanLimbTube = prepareHumanLimbTube(
    HUMAN_FOOT_FORM,
    [heel, ball!],
    UP,
    body,
    noteHumanGirths(notes, "foot"),
    V.sub(big!, little!),
  );
  const parts: Record<string, IHumanSkinSketch> = {};
  const forms: readonly (readonly [string, IHumanDigitForm])[] = Object.entries(
    HUMAN_TOE_FORMS,
  );
  const toes: readonly IHumanLimbTube[] = partHumanToes(
    forms.map(([name, form]) =>
      prepareHumanLimbTube(
        form.skin,
        ...layHumanDigit(form, { ...joints, leftCalcaneus: heel }, UP),
        body,
        noteHumanGirths(notes, name),
      ),
    ),
  );
  for (const [i, [name, form]] of forms.entries()) {
    const { skin, nail } = drawHumanDigit(
      form,
      raiseHumanDigit(toes[i]!, foot),
    );
    parts[name] = skin;
    parts[`${name}Nail`] = nail;
  }
  // The foot passes onto the leg, and joins it as broad as the ankle is.
  parts.foot = {
    ...drawHumanTube(foot, turns, STEP, DETAIL, (place, turn) => layHumanTrunkBesideLimbs(foot, [ankle], place, turn)), half: ankle.girdle,
  };
  return { sole: foot, parts };
}

/**
 * The foot goes from the middle of the heel bone to the ball. That middle lies
 * under the ankle at this share of its height. ESTIMATE: read on one woman.
 */
const HEEL: number = 0.42;
/** Points of a sketch, the distance of the sketches and the finest cell of the skin, in millimetres. */
const POINTS: number = 36;
const STEP: number = 9;

const DETAIL: number = 5.6;
