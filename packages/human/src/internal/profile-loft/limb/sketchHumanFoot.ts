import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
} from "@automovie/interface";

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
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";
import { raiseHumanDigit } from "./raiseHumanDigit";
import { readHumanHeel } from "./readHumanHeel";
import { seatHumanInstep } from "./seatHumanInstep";
import { standHumanTube } from "./standHumanTube";

const UP: AutoMovieVector3Tuple = [0, 1, 0];

/**
 * The foot goes from the middle of the heel bone to the ball. That middle lies
 * under the ankle at this share of its height. ESTIMATE: read on one woman.
 */
const HEEL: number = 0.42;
/** Share of the foot's breadth that the outer metatarsal heads stand apart. */
const HEADS: number = HUMAN_FOOT_PRIOR_PRIOR.toes.at(-1)!.head -
  HUMAN_FOOT_PRIOR_PRIOR.toes[0]!.head;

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
  body: Pick<IAutoMovieHumanBodyMeasures, HumanLimbTape> & Partial<Pick<IAutoMovieHumanBodyMeasures, "heelBreadth" | "bimalleolarBreadth">>,
  ankle: Pick<IHumanLimbTube, "girdle">, notes: IAutoMovieConstructionDiagnostic[],
  forms?: Pick<IHumanSkinForms, "foot" | "toes">,
): { readonly sole: IHumanLimbTube; readonly parts: Readonly<Record<string, IHumanSkinSketch>> } {
  const [joint, ball, big, little]: AutoMovieVector3Tuple[] =
    ["leftFoot", "leftToe2Proximal", "leftHalluxProximal", "leftToe5Proximal"].map(
      (name) => readHumanJoint(joints, name),
    );
  const footForm = forms?.foot ?? HUMAN_FOOT_FORM;
  const across: AutoMovieVector3Tuple = V.sub(big!, little!);
  const heel0: AutoMovieVector3Tuple = [joint![0], HEEL * joint![1], joint![2]];
  const lay = (heelBreadth: number | undefined, told: IAutoMovieConstructionDiagnostic[]): IHumanLimbTube => {
    const standing: IHumanLimbTube = standHumanTube(
      prepareHumanLimbTube(
        footForm,
        [heel0, ball!],
        UP,
        { ...body, heelBreadth, ballBreadth: V.norm(across) / HEADS },
        noteHumanGirths(told, "foot"),
        across,
      ),
      [heel0, ball!],
      "both",
    );
    return body.bimalleolarBreadth
      ? seatHumanInstep(standing, joint!, body.bimalleolarBreadth / 2)
      : standing;
  };
  // The section takes the breadth square to its bone, and the survey square to the foot. What the survey reads too much on the laid skin is
  // asked of the section too little. Both change nearly alike, so one correction is enough.
  const told: IAutoMovieConstructionDiagnostic[] = [];
  let foot: IHumanLimbTube = lay(body.heelBreadth, told);
  const taken: boolean = body.heelBreadth !== undefined && footForm.stations.some(({ calipers }) => calipers?.[0] === "heelBreadth") &&
    !told.some(({ detail }) => detail.startsWith("heelBreadth"));
  const heelBreadth: number | null = taken ? readHumanHeel(foot, joints) : null;
  if (heelBreadth !== null) {
    told.length = 0;
    foot = lay(2 * body.heelBreadth! - heelBreadth, told);
  }
  notes.push(...told);
  const heel: AutoMovieVector3Tuple = foot.frame(0).origin;
  const turns: number[] = Array.from(
    { length: POINTS },
    (_, i) => 360 * i / POINTS,
  );
  const scale: number = Math.min(
    1.2,
    Math.max(0.7, body.ballOfFootCircumference / FOOT_SCALE_REF),
  );
  const footDetail: number = DETAIL * scale;
  const footStep: number = STEP * Math.min(1, scale);
  const toeDetail: number = HUMAN_DIGIT_DETAIL * scale;
  const parts: Record<string, IHumanSkinSketch> = {};
  const formsList: readonly (readonly [string, IHumanDigitForm])[] = Object.entries(
    forms?.toes ?? HUMAN_TOE_FORMS,
  );
  const bones = { ...joints, leftCalcaneus: heel };
  const toes: readonly IHumanLimbTube[] = partHumanToes(
    formsList.map(([name, form]) => {
      const raw: IHumanLimbTube = prepareHumanLimbTube(
        form.skin,
        ...layHumanDigit(form, bones, UP),
        body,
        noteHumanGirths(notes, name),
      );
      // Grounding moves every toe up or down by a slope of its own. The gap between two toes is therefore
      // set on the grounded skins, and the root is buried in the foot last.
      return standHumanTube(
        raw,
        [raw.frame(1).origin, raw.frame(raw.reach.to).origin],
        "end",
      );
    }),
    toeDetail,
  );
  for (const [i, [name, form]] of formsList.entries()) {
    const { skin, nail } = drawHumanDigit(
      form,
      raiseHumanDigit(toes[i]!, foot),
      toeDetail,
    );
    parts[name] = skin;
    parts[`${name}Nail`] = nail;
  }
  // The leg passes onto the foot. Were the foot to pass onto the leg too, a groove would run round the ankle between them.
  const tapes = footForm.stations.flatMap(({ place, calipers }) =>
    calipers ? [place] : [],
  );
  parts.foot =
    { ...drawHumanTube(foot, turns, footStep, footDetail, foot.at, tapes), half: ankle.girdle };
  return { sole: foot, parts };
}
/** Points of a sketch, reference distance of sketches and finest cell of the foot at adult scale, in millimetres. */
const POINTS: number = 36;
const STEP: number = 9;
const DETAIL: number = 2.8;

/** Reference ball-of-foot circumference for adult cell scaling (ANSUR II female mean, mm). */
const FOOT_SCALE_REF: number = 224;
