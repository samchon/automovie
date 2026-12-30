import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanFingerGirths,
} from "@automovie/interface";

import { HUMAN_FINGER_GIRTHS } from "../../digit/HUMAN_FINGER_GIRTHS";
import { humanKnuckleWidths } from "../../hand/hand-bones/humanKnuckleWidths";
import type { IHumanSkinForms } from "../IHumanSkinForms";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { noteHumanGirths } from "../noteHumanGirths";
import { readHumanJoint } from "../readHumanJoint";
import { HUMAN_DIGIT_DETAIL } from "./HUMAN_DIGIT_DETAIL";
import { HUMAN_FINGER_FORMS } from "./HUMAN_FINGER_FORMS";
import { HUMAN_PALM_FORM } from "./HUMAN_PALM_FORM";
import type { HumanGirthMiss } from "./HumanGirthMiss";
import type { IHumanDigitForm } from "./IHumanDigitForm";
import type { IHumanGirths } from "./IHumanGirths";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { drawHumanDigit } from "./drawHumanDigit";
import { layHumanDigit } from "./layHumanDigit";
import { leadHumanPalm } from "./leadHumanPalm";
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
 * @param arm Skin of the arm out of which the palm runs. A hand alone has none.
 * @returns The skin of the palm, which the arm goes on into, and the digits with their nails by name.
 */
export function sketchHumanHand(
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>,
  body: Pick<IAutoMovieHumanBodyMeasures, "handCircumference" | "wristCircumference"> & Partial<IHumanGirths>,
  notes: IAutoMovieConstructionDiagnostic[], girths: IAutoMovieHumanFingerGirths = {},
  forms?: Pick<IHumanSkinForms, "palm" | "fingers">, arm?: IHumanLimbTube,
): { readonly palm: IHumanLimbTube; readonly digits: Readonly<Record<string, IHumanSkinSketch>> } {
  const [wrist, middle, index, little]: AutoMovieVector3Tuple[] =
    ["leftHand", "leftMiddleProximal", "leftIndexProximal", "leftLittleProximal"].map(
      (name) => readHumanJoint(joints, name),
    );
  // The knuckles lie on a line, and the back of the hand holds it and the metacarpal.
  const line: AutoMovieVector3Tuple = V.sub(index!, little!);
  const along: AutoMovieVector3Tuple = V.sub(middle!, wrist!);
  const back: AutoMovieVector3Tuple = V.cross(line, along);
  const { form: palmForm, sizes } = forms?.palm
    ? { form: forms.palm, sizes: body }
    : fitPalm(body, line, along, back, notes);
  const own: IHumanLimbTube = prepareHumanLimbTube(
    palmForm,
    [wrist!, middle!],
    back,
    sizes,
    noteHumanGirths(notes, "palm"),
    line,
  );
  const palm: IHumanLimbTube = arm ? leadHumanPalm(own, arm, notes) : own;
  const digitDetail: number = HUMAN_DIGIT_DETAIL *
    Math.min(1.2, Math.max(0.7, body.handCircumference / HAND_SCALE_REF));
  const digits: Record<string, IHumanSkinSketch> = {};
  for (
    const [name, usual] of
    Object.entries(forms?.fingers ?? HUMAN_FINGER_FORMS)
  ) {
    const field: keyof IAutoMovieHumanFingerGirths = HUMAN_FINGER_GIRTHS[name]!;
    const form: IHumanDigitForm = sizeHumanDigit(usual, body, girths[field]);
    const note: HumanGirthMiss = noteHumanGirths(notes, name);
    const bare: IHumanLimbTube = prepareHumanLimbTube(
      form.skin,
      ...layHumanDigit(form, joints, back),
      body,
      girths[field] === undefined
        ? note
        : (measure, ...rest) =>
            note(measure === "thumbBreadth" ? measure : field, ...rest),
    );
    const tube: IHumanLimbTube = raiseHumanDigit(bare, palm);
    const { skin, nail, extensor, crease } = drawHumanDigit(form, tube, digitDetail, { node: name, notes });
    digits[name] = skin;
    digits[`${name}Extensor`] = extensor;
    digits[`${name}Crease`] = crease;
    digits[`${name}Nail`] = nail;
  }
  return { palm, digits };
}

/**
 * Fit the two metacarpal heads to the width across their bones. The girth
 * fitter then distributes the rest of the tape around the palm as usual.
 *
 * ESTIMATE from the default form with 200 mm hand and 160 mm wrist tapes.
 * Without lean its width is 87.54 mm. At slope 1/4 it is 85.34 mm, a loss
 * of 0.37 times the girth times the loss in the projected knuckle span.
 * Halving the relief there takes 3.15 mm off the width at the same girth.
 * These ratios seed the pads. The fit measures the actual section and
 * corrects its remaining breadth error together with the tape error.
 */
function fitPalm<Body extends Pick<IAutoMovieHumanBodyMeasures, "handCircumference"> & Partial<IHumanGirths>>(
  body: Body,
  line: AutoMovieVector3Tuple,
  along: AutoMovieVector3Tuple,
  back: AutoMovieVector3Tuple,
  notes: IAutoMovieConstructionDiagnostic[],
): { readonly form: IHumanLimbForm; readonly sizes: Body } {
  if (!body.sex) return { form: HUMAN_PALM_FORM, sizes: body };
  const across: number = V.norm(back) / V.norm(along);
  const breadth: number = humanKnuckleWidths.breadth(body.sex, across);
  const girth: number = body.handCircumference;
  // The front axis is perpendicular to both the knuckle line and the
  // metacarpal. Only the side component shortens in this projection.
  const cosine: number = across / V.norm(line);
  const span: number = breadth / cosine;
  if (!(span > 0 && span < girth / 2)) {
    notes.push({
      node: "palm",
      contract: "a hand breadth attainable at the stated girth",
      detail: `Cannot place the knuckle pads at ${breadth} mm across a ${girth} mm tape. Kept the original pads.`,
    });
    return { form: HUMAN_PALM_FORM, sizes: body };
  }
  const sizes: Body = Object.create(body, { knuckleBreadth: { value: span } });
  const projected: number = 0.4377 - 0.37 * (1 - cosine);
  const scale: number = Math.max(0, 1 + (breadth / girth - projected) / 0.031);
  const swellings = HUMAN_PALM_FORM.swellings;
  const pad = (key: string): IHumanLimbForm.ISwelling => {
    const head = swellings[key]!;
    return { ...head, height: head.height * scale };
  };
  return {
    sizes,
    form: {
      ...HUMAN_PALM_FORM,
      swellings: { ...swellings, indexHead: pad("indexHead"), littleHead: pad("littleHead") },
    },
  };
}

/** Reference hand circumference for adult digit cell scaling (ANSUR II female mean, mm). */
const HAND_SCALE_REF: number = 186;
