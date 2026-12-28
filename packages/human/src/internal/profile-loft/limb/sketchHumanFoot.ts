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
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbRest } from "./IHumanLimbRest";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { drawHumanDigit } from "./drawHumanDigit";
import { drawHumanTube } from "./drawHumanTube";
import { layHumanDigit } from "./layHumanDigit";
import { measureHumanLimb } from "./measureHumanLimb";
import { partHumanToes } from "./partHumanToes";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";
import { raiseHumanDigit } from "./raiseHumanDigit";
import { readHumanHeel } from "./readHumanHeel";
import { seatHumanInstep } from "./seatHumanInstep";
import { shapeHumanLimb } from "./shapeHumanLimb";
import { standHumanTube } from "./standHumanTube";
import { tapeHumanSkin } from "./tapeHumanSkin";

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
 * @returns The skin of the foot, the foot and the toes with their nails by name, and the rounds that the fits of the foot took.
 */
export function sketchHumanFoot(
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>,
  body: Pick<IAutoMovieHumanBodyMeasures, HumanLimbTape> & Partial<Pick<IAutoMovieHumanBodyMeasures, "heelBreadth" | "bimalleolarBreadth">>,
  ankle: Pick<IHumanLimbTube, "girdle">, notes: IAutoMovieConstructionDiagnostic[],
  forms?: Pick<IHumanSkinForms, "foot" | "toes">,
): { readonly sole: IHumanLimbTube; readonly parts: Readonly<Record<string, IHumanSkinSketch>>; readonly rounds: number; readonly fitRounds: readonly number[] } {
  const [joint, ball, big, little]: AutoMovieVector3Tuple[] =
    ["leftFoot", "leftToe2Proximal", "leftHalluxProximal", "leftToe5Proximal"].map(
      (name) => readHumanJoint(joints, name),
    );
  const footForm = forms?.foot ?? HUMAN_FOOT_FORM;
  const across: AutoMovieVector3Tuple = V.sub(big!, little!);
  const heel0: AutoMovieVector3Tuple = [joint![0], HEEL * joint![1], joint![2]];
  const lay = (form: IHumanLimbForm, told: IAutoMovieConstructionDiagnostic[], earlier?: IHumanLimbRest): IFoot => {
    const fitted: IHumanLimbTube = prepareHumanLimbTube(
      form,
      [heel0, ball!],
      UP,
      { ...body, ballBreadth: V.norm(across) / HEADS },
      noteHumanGirths(told, "foot"),
      across,
      false,
      0,
      earlier,
    );
    const standing: IHumanLimbTube = standHumanTube(
      fitted,
      [heel0, ball!],
      "both",
    );
    return {
      rest: fitted.rest,
      tube: body.bimalleolarBreadth
        ? seatHumanInstep(standing, joint!, body.bimalleolarBreadth / 2)
        : standing,
    };
  };
  // The section takes the breadth square to its bone, and the survey square to the foot. What the survey reads too much on the laid skin is
  // asked of the section too little. Both change nearly alike, so one correction is enough. It states the proportion of this one section, so
  // the fit starts from the other ones as they rest and has only the tape of the heel left to meet.
  const told: IAutoMovieConstructionDiagnostic[] = [];
  const first: IFoot = lay(footForm, told);
  let foot: IHumanLimbTube = first.tube;
  const fitRounds: number[] = [first.rest?.rounds ?? 0];
  let rounds: number = fitRounds[0]!;
  const at: number = footForm.stations.findIndex(({ calipers }) => calipers?.[0] === "heelBreadth");
  const taken: boolean = body.heelBreadth !== undefined && at >= 0 && first.rest !== undefined &&
    !told.some(({ detail }) => detail.startsWith("heelBreadth"));
  const heelBreadth: number | null = taken ? readHumanHeel(foot, joints) : null;
  if (heelBreadth !== null) {
    told.length = 0;
    const { ratio, rest } = broadenHeel(
      footForm,
      { ...body, ballBreadth: V.norm(across) / HEADS },
      first.rest!,
      at,
      body.heelBreadth! - heelBreadth,
    );
    const second: IFoot = lay(
      { ...footForm, stations: footForm.stations.map((station, i) => (i === at ? { ...station, ratio, calipers: undefined } : station)) },
      told,
      rest,
    );
    foot = second.tube;
    const secondRounds: number = second.rest?.rounds ?? 0;
    fitRounds.push(secondRounds);
    rounds += secondRounds;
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
  return { sole: foot, parts, rounds, fitRounds };
}

/**
 * Make one section broader and by as much less deep, and rescale its radius to preserve its
 * swelled girth so the warm-started second fit settles in one or two rounds.
 */
function broadenHeel(
  form: IHumanLimbForm,
  body: Parameters<typeof measureHumanLimb>[1],
  rest: IHumanLimbRest,
  at: number,
  more: number,
): { readonly ratio: number; readonly rest: IHumanLimbRest } {
  const station = rest.stations[at]!;
  const across: number = 2 * rest.radii[at]! / (1 + station.ratio);
  const ratio: number = (across * station.ratio - more / 2) / (across + more / 2);
  const { girths, swellings } = measureHumanLimb(form, body);
  const stations = rest.stations.map((one, i) => (i === at ? { ...one, ratio, calipers: undefined } : one));
  const radii = [...rest.radii];
  const open = { ...form.reach, round: undefined };
  const target: number = girths[at]!;
  const place: number = stations[at]!.place;
  const lifts = shapeHumanLimb.prepareLifts(form.swellings, swellings);
  let prevR: number | undefined;
  let prevErr: number | undefined;
  for (let step: number = 0; step < 6; ++step) {
    const skin = shapeHumanLimb({ ...form, stations, reach: open }, radii, swellings, undefined, lifts);
    const drawn: number = tapeHumanSkin(skin.sample(place).radii);
    if (drawn <= 0) break;
    const err: number = drawn - target;
    if (Math.abs(err) <= 0.0005) break;
    const r: number = radii[at]!;
    const nextR: number =
      prevR !== undefined && prevErr !== undefined && Math.abs(err - prevErr) > 1e-9
        ? r - err * (r - prevR) / (err - prevErr)
        : r * target / drawn;
    prevR = r;
    prevErr = err;
    radii[at] = nextR;
  }
  return { ratio, rest: { ...rest, radii, stations } };
}

/** A standing foot, and where the fit of its sections came to rest. */
interface IFoot {
  readonly tube: IHumanLimbTube;
  readonly rest: IHumanLimbRest | undefined;
}

/** Points of a sketch, reference distance of sketches and finest cell of the foot at adult scale, in millimetres. */
const POINTS: number = 36;
const STEP: number = 9;
const DETAIL: number = 2.8;

/** Reference ball-of-foot circumference for adult cell scaling (ANSUR II female mean, mm). */
const FOOT_SCALE_REF: number = 224;
