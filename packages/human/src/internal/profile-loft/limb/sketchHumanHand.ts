import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanFingerGirths,
} from "@automovie/interface";

import { HUMAN_FINGER_GIRTHS } from "../../digit/HUMAN_FINGER_GIRTHS";
import type { IHumanSkinForms } from "../IHumanSkinForms";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { noteHumanGirths } from "../noteHumanGirths";
import { readHumanJoint } from "../readHumanJoint";
import { HUMAN_DIGIT_DETAIL } from "./HUMAN_DIGIT_DETAIL";
import { HUMAN_FINGER_FORMS } from "./HUMAN_FINGER_FORMS";
import { HUMAN_PALM_FORM } from "./HUMAN_PALM_FORM";
import type { HumanGirthMiss } from "./HumanGirthMiss";
import type { HumanLimbTape } from "./HumanLimbTape";
import type { IHumanDigitForm } from "./IHumanDigitForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { drawHumanDigit } from "./drawHumanDigit";
import { layHumanDigit } from "./layHumanDigit";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";
import { raiseHumanDigit } from "./raiseHumanDigit";
import { sizeHumanDigit } from "./sizeHumanDigit";

/**
 * Lay the left hand of one person: the palm round the third metacarpal and the
 * digits round their bones. The palm ends round between the roots of the
 * fingers, which leaves the webs.
 *
 * @param joints Joints of the person, in millimetres: left, up and forward.
 * @param notes Takes what the hand does not reach.
 * @param girths The girths that were taken of single fingers of this hand.
 * @returns The skin of the palm, which the arm goes on into, and the digits with their nails by name.
 */
export function sketchHumanHand(
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>,
  body: Pick<IAutoMovieHumanBodyMeasures, HumanLimbTape> & Partial<Pick<IAutoMovieHumanBodyMeasures, "wristSkinBreadth" | "wristDepth">>,
  notes: IAutoMovieConstructionDiagnostic[], girths: IAutoMovieHumanFingerGirths = {},
  forms?: Pick<IHumanSkinForms, "palm" | "fingers">,
): { readonly palm: IHumanLimbTube; readonly digits: Readonly<Record<string, IHumanSkinSketch>> } {
  const [wrist, middle, index, little]: AutoMovieVector3Tuple[] =
    ["leftHand", "leftMiddleProximal", "leftIndexProximal", "leftLittleProximal"].map((name) => readHumanJoint(joints, name));
  // The knuckles lie on a line, and the back of the hand holds it and the metacarpal.
  const line: AutoMovieVector3Tuple = V.sub(index!, little!);
  const back: AutoMovieVector3Tuple = V.cross(line, V.sub(middle!, wrist!));
  const basePalm = forms?.palm ?? HUMAN_PALM_FORM;
  const palmForm = body.wristSkinBreadth !== undefined && body.wristDepth !== undefined && body.wristSkinBreadth > 1
    ? {
      ...basePalm,
      stations: basePalm.stations.map((st) =>
        (st.place < 0 && st.girth.wristCircumference !== undefined
          ? { ...st, ratio: Math.min(0.95, Math.max(0.50, body.wristDepth! / body.wristSkinBreadth!)) }
          : st)),
    }
    : basePalm;
  const palm: IHumanLimbTube = prepareHumanLimbTube(
    palmForm,
    [wrist!, middle!],
    back,
    body,
    noteHumanGirths(notes, "palm"),
    line,
  );
  const digitDetail: number = HUMAN_DIGIT_DETAIL * Math.min(1.2, Math.max(0.7, body.handCircumference / HAND_SCALE_REF));
  const digits: Record<string, IHumanSkinSketch> = {};
  for (const [name, usual] of Object.entries(forms?.fingers ?? HUMAN_FINGER_FORMS)) {
    const field: keyof IAutoMovieHumanFingerGirths = HUMAN_FINGER_GIRTHS[name]!;
    const form: IHumanDigitForm = sizeHumanDigit(usual, body, girths[field]);
    const note: HumanGirthMiss = noteHumanGirths(notes, name);
    const bare: IHumanLimbTube = prepareHumanLimbTube(
      form.skin,
      ...layHumanDigit(form, joints, back),
      body,
      girths[field] === undefined ? note : (_, ...rest) => note(field, ...rest),
    );
    const tube: IHumanLimbTube = raiseHumanDigit(bare, palm);
    const { skin, nail } = drawHumanDigit(form, tube, digitDetail);
    digits[name] = skin;
    digits[`${name}Nail`] = nail;
  }
  return { palm, digits };
}

/** Reference hand circumference for adult digit cell scaling (ANSUR II female mean, mm). */
const HAND_SCALE_REF: number = 186;
