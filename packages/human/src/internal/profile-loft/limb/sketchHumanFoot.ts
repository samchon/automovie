import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic, IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { HUMAN_FOOT_PRIOR_PRIOR } from "../../foot/foot-prior/HUMAN_FOOT_PRIOR_PRIOR";
import type { IHumanSkinForms } from "../IHumanSkinForms";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { noteHumanGirths } from "../noteHumanGirths";
import { readHumanJoint } from "../readHumanJoint";
import { HUMAN_DIGIT_DETAIL } from "./HUMAN_DIGIT_DETAIL";
import { HUMAN_FOOT_FORM } from "./HUMAN_FOOT_FORM";
import { HUMAN_TOE_FORMS } from "./HUMAN_TOE_FORMS";
import type { HumanLimbTape } from "./HumanLimbTape";
import type { IHumanDigitForm } from "./IHumanDigitForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { drawHumanDigit } from "./drawHumanDigit";
import { drawHumanTube } from "./drawHumanTube";
import { layHumanDigit } from "./layHumanDigit";
import { partHumanToes } from "./partHumanToes";
import { prepareHumanLimbFit } from "./prepareHumanLimbFit";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";
import { raiseHumanDigit } from "./raiseHumanDigit";

const UP: AutoMovieVector3Tuple = [0, 1, 0];

/**
 * The foot goes from the middle of the heel bone to the ball. That middle lies
 * under the ankle at this share of its height. ESTIMATE: read on one woman.
 */
const HEEL: number = 0.42;
/** Share of the foot's breadth that the outer metatarsal heads stand apart. */
const HEADS: number = HUMAN_FOOT_PRIOR_PRIOR.toes.at(-1)!.head - HUMAN_FOOT_PRIOR_PRIOR.toes[0]!.head;

/** Points of a sketch, reference distance of sketches and finest cell of the foot at adult scale, in millimetres. */
const POINTS: number = 36;
const STEP: number = 9;
const DETAIL: number = 2.8;
/** Reference ball-of-foot circumference for adult cell scaling (ANSUR II female mean, mm). */
const FOOT_SCALE_REF: number = 224;

/** Plantar sampling directions (degrees) around the sole bottom (270°) for floor-bearing calibration. */
const SOLE_TURNS: readonly number[] = [250, 270, 290];

/**
 * Draw the left foot of one person: the foot from the heel to the ball and the
 * toes round their bones, standing on the floor.
 *
 * @param joints Joints of the person, in millimetres: left, up and forward.
 * @param ankle The leg at the ankle, whose girth the join of both takes.
 * @param notes Takes what the foot does not reach.
 * @returns The skin of the foot, and the foot and the toes with their nails by name.
 */
export function sketchHumanFoot(
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>,
  body: Pick<IAutoMovieHumanBodyMeasures, HumanLimbTape> & Partial<Pick<IAutoMovieHumanBodyMeasures, "heelBreadth">>,
  ankle: Pick<IHumanLimbTube, "girdle">, notes: IAutoMovieConstructionDiagnostic[],
  forms?: Pick<IHumanSkinForms, "foot" | "toes">,
): { readonly sole: IHumanLimbTube; readonly parts: Readonly<Record<string, IHumanSkinSketch>> } {
  const [joint, ball, big, little]: AutoMovieVector3Tuple[] =
    ["leftFoot", "leftToe2Proximal", "leftHalluxProximal", "leftToe5Proximal"].map((name) => readHumanJoint(joints, name));
  const footForm = forms?.foot ?? HUMAN_FOOT_FORM;
  const across: AutoMovieVector3Tuple = V.sub(big!, little!);
  const heel0: AutoMovieVector3Tuple = [joint![0], HEEL * joint![1], joint![2]];
  const position: ReturnType<typeof prepareHumanLimbFit> =
    prepareHumanLimbFit(footForm, { ...body, ballBreadth: V.norm(across) / HEADS }, noteHumanGirths(notes, "foot"));
  const trial: IHumanLimbTube = position([heel0, ball!], UP, across);
  // Seat the heel pad and forefoot pad on the floor (y = 0) so stature and standing contact
  // do not sink below the ground when ankle height is low relative to foot girth.
  const soleMin = (from: number, to: number): number => {
    let lowest: number = Infinity;
    for (let step: number = 0; step <= 12; ++step) {
      const place: number = from + (to - from) * step / 12;
      for (const turn of SOLE_TURNS) lowest = Math.min(lowest, trial.at(place, turn)[1]);
    }
    return lowest;
  };
  const heelLift: number = Math.max(0, -soleMin(-0.36, 0.25));
  const ballLift: number = Math.max(0, -soleMin(0.65, 1.05));
  const heel: AutoMovieVector3Tuple = [joint![0], Math.min(joint![1] - 1, heel0[1] + heelLift), joint![2]];
  const footBall: AutoMovieVector3Tuple = [ball![0], ball![1] + ballLift, ball![2]];
  const turns: number[] = Array.from({ length: POINTS }, (_, i) => 360 * i / POINTS);
  const scale: number = Math.min(1.2, Math.max(0.7, body.ballOfFootCircumference / FOOT_SCALE_REF));
  const footDetail: number = DETAIL * scale;
  const footStep: number = STEP * Math.min(1, scale);
  const toeDetail: number = HUMAN_DIGIT_DETAIL * scale;
  const foot: IHumanLimbTube = Object.is(heel[1], heel0[1]) && Object.is(footBall[1], ball![1])
    ? trial : position([heel, footBall], UP, across);
  const parts: Record<string, IHumanSkinSketch> = {};
  const formsList: readonly (readonly [string, IHumanDigitForm])[] = Object.entries(forms?.toes ?? HUMAN_TOE_FORMS);
  const toes: readonly IHumanLimbTube[] = partHumanToes(formsList.map(([name, form]) =>
    prepareHumanLimbTube(form.skin, ...layHumanDigit(form, { ...joints, leftCalcaneus: heel }, UP), body, noteHumanGirths(notes, name))), toeDetail);
  for (const [i, [name, form]] of formsList.entries()) {
    const { skin, nail } = drawHumanDigit(form, raiseHumanDigit(toes[i]!, foot), toeDetail);
    parts[name] = skin;
    parts[`${name}Nail`] = nail;
  }
  // The leg passes onto the foot. Were the foot to pass onto the leg too, a groove would run round the ankle between them.
  parts.foot = { ...drawHumanTube(foot, turns, footStep, footDetail), half: ankle.girdle };
  return { sole: foot, parts };
}
