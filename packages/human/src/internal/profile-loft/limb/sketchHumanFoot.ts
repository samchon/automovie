import { AutoMovieGeometrySolidVector as V, AutoMovieGeometryTolerance as Tolerance, AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";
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
import { leadHumanForefoot } from "./leadHumanForefoot";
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
  // Custom sections can name any tape. Override the local caliper
  // without enumerating unrelated measurements or joint getters.
  const sizes: typeof body & { readonly ballBreadth: number } = Object.create(body, {
    ballBreadth: { value: V.norm(across) / HEADS },
  });
  const breadth = body.bimalleolarBreadth;
  const heel0: AutoMovieVector3Tuple = [joint![0], HEEL * joint![1], joint![2]];
  const way = [heel0, ball!] as const;
  const lay = (form: IHumanLimbForm, told: IAutoMovieConstructionDiagnostic[], earlier?: IHumanLimbRest): IFoot => {
    const fitted: IHumanLimbTube = prepareHumanLimbTube(
      form,
      way,
      UP,
      sizes,
      noteHumanGirths(told, "foot"),
      across,
      false,
      0,
      earlier,
    );
    const standing: IHumanLimbTube = standHumanTube(
      footForm === HUMAN_FOOT_FORM ? leadHumanForefoot(fitted, 0.68, 0.94, 1.1) : fitted,
      way,
      "both",
    );
    return {
      rest: fitted.rest,
      tube: breadth
        ? seatHumanInstep(standing, joint!, breadth / 2)
        : standing,
    };
  };
  // The section is square to its bone, the survey square to the foot. Apply
  // the relative error of the drawn breadth to the stated section. Keep the
  // other fitted sections for the second pass.
  const told: IAutoMovieConstructionDiagnostic[] = [];
  const first: IFoot = lay(footForm, told);
  let foot: IHumanLimbTube = first.tube;
  const fitRounds: number[] = [first.rest?.rounds ?? 0];
  let rounds: number = fitRounds[0]!;
  const tapes: number[] = [];
  let at = -1;
  let ballRow = -1;
  for (const [i, { place, calipers }] of footForm.stations.entries()) {
    if (!calipers) continue;
    tapes.push(place);
    if (at < 0 && calipers[0] === "heelBreadth") at = i;
    if (calipers[0] === "ballBreadth") ballRow = i;
  }
  const taken: boolean = body.heelBreadth !== undefined && at >= 0 && first.rest !== undefined &&
    !told.some(({ detail }) => detail.startsWith("heelBreadth"));
  const heelTape = taken ? readHumanHeel(foot, joints, TURNS) : null;
  const scale: number = Math.min(
    1.2,
    Math.max(0.7, body.ballOfFootCircumference / FOOT_SCALE_REF),
  );
  const footDetail: number = DETAIL * scale;
  const footStep: number = STEP * Math.min(1, scale);
  const toeDetail: number = HUMAN_DIGIT_DETAIL * scale;
  const draw = (foot: IHumanLimbTube) => {
    // The leg passes onto the foot. Were the foot to pass onto the leg too, a groove would run round the ankle between them.
    // The broad ball needs shorter chords round its sides. Carry those directions
    // in from the arch, then back to the even ring before the narrow end closes
    // between the toes. Keeping the ball's bearings there distorted the toe join.
    const from = footForm.stations[ballRow - 2]?.place;
    const middle = footForm.stations[ballRow]?.place;
    const to = footForm.stations[ballRow + 1]?.place;
    let previous: number | undefined;
    let share = 0;
    const atFoot: IHumanLimbTube["at"] = from === undefined || middle === undefined || to === undefined
      ? foot.at
      : (place, turn) => {
        if (place <= from || place >= to || turn === 260 || turn === 280) return foot.at(place, turn);
        if (previous !== place) {
          previous = place;
          const end = place < middle ? from : to;
          share = U.smoothstep((place - end) / (middle - end));
        }
        return foot.at(place, turn + share * BALL_OFFSETS[(turn % 180) / 10]!);
      };
    const sketch = drawHumanTube({ reach: foot.reach, at: atFoot }, TURNS, footStep, footDetail, atFoot, tapes);
    let width: number | undefined;
    const aligned = heelTape?.align(sketch, atFoot, tapes, (drawn) => { width = drawn; });
    return { sketch: aligned ?? sketch, width };
  };
  let drawing: ReturnType<typeof draw>;
  if (heelTape) {
    const asked = body.heelBreadth!;
    const adjust = (more: number) => {
      const { ratio, rest } = broadenHeel(footForm, sizes, first.rest!, at, more);
      const findings: IAutoMovieConstructionDiagnostic[] = [];
      const next = lay(
        { ...footForm, stations: footForm.stations.map((station, i) => (i === at ? { ...station, ratio, calipers: undefined } : station)) },
        findings,
        rest,
      );
      const count = next.rest?.rounds ?? 0;
      fitRounds.push(count);
      rounds += count;
      return { foot: next.tube, drawing: draw(next.tube), findings };
    };
    const more = (asked - heelTape.breadth) * asked / heelTape.breadth;
    let best = adjust(more);
    // The jaw beside the arch can move less than the fitted section.
    // Use the width already read to align the free row. Only a missed
    // tape needs a secant correction, before any toes are drawn.
    const width = best.drawing.width;
    if (more !== 0 && width !== undefined && !Tolerance.withinSize(width, asked)) {
      const response = (width - heelTape.breadth) / (asked - heelTape.breadth);
      if (response > 0.5 && response < 2) {
        const trial = adjust(more / response);
        if (trial.drawing.width !== undefined && Math.abs(trial.drawing.width - asked) < Math.abs(width - asked))
          best = trial;
      }
    }
    foot = best.foot;
    drawing = best.drawing;
    notes.push(...best.findings);
  } else {
    drawing = draw(foot);
    notes.push(...told);
  }
  if (taken) {
    const asked = body.heelBreadth!;
    const place = footForm.stations[at]!.place;
    if (drawing.width === undefined)
      noteHumanGirths(notes, "foot").missing?.("heelBreadth", place, asked, "The heel has no level section behind the ankle.");
    else if (!Tolerance.withinSize(drawing.width, asked))
      noteHumanGirths(notes, "foot")("heelBreadth", place, asked, drawing.width);
  }
  const parts: Record<string, IHumanSkinSketch> = {};
  const formsList: readonly (readonly [string, IHumanDigitForm])[] = Object.entries(
    forms?.toes ?? HUMAN_TOE_FORMS,
  );
  let heel: AutoMovieVector3Tuple | undefined;
  const bones: typeof joints = Object.create(joints, {
    leftCalcaneus: {
      get(): AutoMovieVector3Tuple {
        heel ??= foot.frame(0).origin;
        return heel;
      },
    },
  });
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
  parts.foot = { ...drawing.sketch, half: ankle.girdle };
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
  const opened = { ...form, stations, reach: open };
  let prevR: number | undefined;
  let prevErr: number | undefined;
  for (let step: number = 0; step < 6; ++step) {
    const skin = shapeHumanLimb(opened, radii, swellings, undefined, lifts);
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

/** Directions in degrees at the heel and the end under the toes. */
const TURNS: readonly number[] = Array.from({ length: 36 }, (_, i) => 10 * i);
/**
 * ESTIMATE across builds and ages. The ball is about twice as broad as deep.
 * Shift each ten-degree bearing towards the side, giving six-degree chords
 * through the first twenty-four degrees on either side of the foot.
 * Keep the bearings beside the sole on the standing grid. Moving 260° to 257° left the lowest pad between samples.
 */
const BALL_OFFSETS: readonly number[] = [
  0, -4, -8, -12, -16, -16, -14, -10, -5,
  0, 5, 10, 14, 16, 16, 12, 8, 4,
];
/** Reference distance of sketches and finest cell of the foot at adult scale, in millimetres. */
const STEP: number = 9;
const DETAIL: number = 2.8;

/** Reference ball-of-foot circumference for adult cell scaling (ANSUR II female mean, mm). */
const FOOT_SCALE_REF: number = 224;
