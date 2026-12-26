import {
  type AutoMovieGeometryLoftAssembly,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic, IAutoMovieHumanBodyMeasures, IAutoMovieHumanFingerGirths, IAutoMovieHumanPair,
} from "@automovie/interface";

import { HUMAN_SHOULDER_DATUM_FORWARD } from "../../arm/shoulder-datum/HUMAN_SHOULDER_DATUM_FORWARD";
import type { IHumanSkinForms } from "../IHumanSkinForms";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { matchHumanSides } from "../matchHumanSides";
import { nameHumanRightParts } from "../nameHumanRightParts";
import { noteHumanGirths } from "../noteHumanGirths";
import { readHumanJoint } from "../readHumanJoint";
import { reflectHumanJoints } from "../reflectHumanJoints";
import { HUMAN_ANKLE_REACH } from "./HUMAN_ANKLE_REACH";
import { HUMAN_ARM_FORM } from "./HUMAN_ARM_FORM";
import { HUMAN_HEAD_REACH } from "./HUMAN_HEAD_REACH";
import { HUMAN_LEG_FORM } from "./HUMAN_LEG_FORM";
import type { HumanHipSizes } from "./HumanHipSizes";
import type { HumanLimbTape } from "./HumanLimbTape";
import type { IHumanHipFit } from "./IHumanHipFit";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import type { IHumanTrunk } from "./IHumanTrunk";
import { fitHumanHipLayout } from "./fitHumanHipLayout";
import { fitHumanHipProfiles } from "./fitHumanHipProfiles";
import { formHumanHip } from "./formHumanHip";
import { layHumanLimbOnTrunk } from "./layHumanLimbOnTrunk";
import { leanHumanLimb } from "./leanHumanLimb";
import { missHumanHip } from "./missHumanHip";
import { placeHumanSketches } from "./placeHumanSketches";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";
import { readHumanHip } from "./readHumanHip";
import { sinkHumanLimb } from "./sinkHumanLimb";
import { sketchHumanFoot } from "./sketchHumanFoot";
import { sketchHumanHand } from "./sketchHumanHand";
import { tapeHumanShoulders } from "./tapeHumanShoulders";

type ISketch = AutoMovieGeometryLoftAssembly.ISketch;

/** Reference stature for adult body cell and step scaling (ANSUR II female mean, mm). */
const BODY_SCALE_REF: number = 1650;

/** Finest cell of the body's skin at reference stature, in millimetres. */
const DETAIL: number = 2.8;

/** Two sketches lie this far apart at most at reference stature, in millimetres. The narrowest muscle spans two steps. */
const STEP: number = 13;

/** Points of half a sketch of the trunk, from the back to the front. */
const HALF: number = 37;

/** Directions of the points of a limb's sketch, in degrees. */
const ROUND: readonly number[] = Array.from({ length: 42 }, (_, i) => 360 * i / 42);
/** The knuckles and the pads of the palm are narrower than any muscle. Its sketches lie this far apart at most, in millimetres. */
const PALM_STEP: number = 4.5;
/** The palm's end closes in a point this share of its bone after the last sketch. */
const CLOSE: number = 0.004;

/** The point that closes an end lies this share of the end's radius beyond it. */
const DOME: number = 0.35;

/** Bones on each side of the hip's tape, along the trunk and along the leg, whose sketches it can cross. */
const BESIDE: readonly [trunk: number, leg: number] = [0.2, 0.3];

/** Places of the trunk and arm crossed by the shoulder tape, with room at both ends. */
const SHOULDERS: { readonly trunk: readonly [number, number]; readonly arm: number } = { trunk: [2.2, 3.4], arm: 1.5 };
/** Two tapes over the back that agree to a millimetre are the same to a tailor. */
const BACK_TAPE: number = 1;

/** The front axis of the trunk and of every limb starts straight ahead. */
const AHEAD: AutoMovieVector3Tuple = [0, 0, 1];

/**
 * Draw the trunk, an arm with its hand and a leg with its foot of one person from
 * the girths, and join them and the head.
 *
 * The trunk, the arm and the leg are whole bodies that lie in each other. Each has
 * its own skin up to where it dives under the other, and their join rounds the
 * line where they cross. Were one of them drawn onto the skin of the other first,
 * that move would stand on both as a ripple. Beside the hip the skins of the trunk
 * and the leg run along each other. There each dives over the whole stretch on
 * which the other one is bare, so they cross at a small angle and no groove shows.
 *
 * Every limb is drawn as a left one. Where the joints of the right side are no
 * reflections of the left ones, or its fingers have other girths, its limbs are drawn once more in the mirror, and
 * each half of the trunk follows the thigh of its own side.
 *
 * @param joints Joints of the person, in millimetres: left, up and forward. `leftShoulder` is the clavicle's joint with the breastbone.
 * @param trunk The trunk's form as `layHumanTrunk` lays it on the person.
 * @param head The head on the person.
 * @param notes Takes what the body does not reach.
 * @param fingers The girths that were taken of single fingers.
 * @returns All parts by name, with a right limb that differs as `<name>.right`. The root of the head lies on the trunk's skin.
 */
export function sketchHumanBody(
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>, body: Pick<IAutoMovieHumanBodyMeasures,
    HumanLimbTape | "highHipCircumference" | "hipBreadth" | "buttockDepth" | "acrossBackShoulderWidth" | "biacromialBreadth" | "cervicaleHeight" | "stature" | "lordoticAngle" | "kyphoticAngle">
    & Partial<Pick<IAutoMovieHumanBodyMeasures, "calfHeight" | "inseam" | "midpatellaHeight" | "axillaHeight" | "waistHeight" | "backNeckToWaist" | "glutealFurrowHeight" | "wristSkinBreadth" | "wristDepth" | "thumbBreadth" | "heelBreadth">>,
  { form: trunkForm, way }: IHumanTrunk, head: ISketch, notes: IAutoMovieConstructionDiagnostic[] = [], fingers: IAutoMovieHumanPair<IAutoMovieHumanFingerGirths> = { left: {}, right: {} },
  forms?: Omit<IHumanSkinForms, "head" | "ear">,
  rightForms?: Omit<IHumanSkinForms, "head" | "ear">,
): Readonly<Record<string, IHumanSkinSketch>> {
  const at = (names: readonly string[], own: typeof joints): AutoMovieVector3Tuple[] => names.map((name) => readHumanJoint(own, name));
  // Joints that match their reflection serve both sides.
  const reflected = reflectHumanJoints(joints);
  const independentFingers = !matchHumanSides(fingers.left, fingers.right);
  const mirror = reflected ?? (rightForms || independentFingers ? joints : null);
  /** Each side with the notes on its limbs. */
  const sides = [joints, ...(mirror ? [mirror] : [])].map((own, index) => ({
    own,
    drawing: index ? rightForms ?? forms : forms,
    legJoints: at(["leftUpperLeg", "leftLowerLeg", "leftFoot"], own),
  }));
  // An independent hand changes neither hip. A different foot does not
  // change the arm. Keep both named drawings and their findings in order.
  const other = rightForms ?? forms;
  const first = [sides[0]!];
  const upper = reflected || independentFingers || forms?.arm !== other?.arm ||
    forms?.palm !== other?.palm || forms?.fingers !== other?.fingers ? sides : first;
  const lower = reflected || forms?.leg !== other?.leg ||
    forms?.foot !== other?.foot || forms?.toes !== other?.toes ? sides : first;
  const layHip = (fit: IHumanHipFit): {
    readonly hips: readonly IHip[];
    readonly trunkNotes: readonly IAutoMovieConstructionDiagnostic[];
    readonly legNotes: readonly (readonly IAutoMovieConstructionDiagnostic[])[];
  } => {
    const girths: typeof body = { ...body, hipCircumference: fit.girth };
    const trunkNotes: IAutoMovieConstructionDiagnostic[] = [];
    const bare: IHumanLimbTube = prepareHumanLimbTube(
      formHumanHip(trunkForm, fit), way, AHEAD, girths, noteHumanGirths(trunkNotes, "trunk"), undefined, true);
    const legNotes: IAutoMovieConstructionDiagnostic[][] = [];
    const hips: readonly IHip[] = lower.map(({ legJoints, drawing }) => {
      const ownLegNotes: IAutoMovieConstructionDiagnostic[] = [];
      legNotes.push(ownLegNotes);
      const legForm: IHumanLimbForm = adaptLegForm(drawing?.leg ?? HUMAN_LEG_FORM, legJoints, girths);
      const thigh: IHumanLimbTube = prepareHumanLimbTube(formHumanHip(legForm, fit),
        legJoints, AHEAD, girths, noteHumanGirths(ownLegNotes, "leg"), undefined, true);
      // The trunk's sides begin to dive where the side of the leg comes up bare.
      const root: number = bare.placeOf(thigh.at(thigh.reach.root, 0)) ?? bare.reach.root;
      return [{ ...bare, reach: { ...bare.reach, root } }, thigh];
    });
    return { hips, trunkNotes, legNotes };
  };
  const bodyScale: number = Math.min(1.15, Math.max(0.65, body.stature / BODY_SCALE_REF));
  const detail: number = DETAIL * bodyScale;
  const step: number = STEP * Math.min(1, bodyScale);
  const palmStep: number = PALM_STEP * Math.min(1, bodyScale);
  const { place: seat } = trunkForm.swellings.buttock!;
  const missHip = (measure: string, asked: number, drawn: number): void => noteHumanGirths(notes, "trunk")(measure, seat, asked, drawn);
  // A single band spans the two thighs even when their joints or forms differ.
  const sizeHip = (hips: readonly IHip[]): HumanHipSizes => {
    const trunk = drawTrunk(hips.map(([bare]) => bare), detail, step, [seat - BESIDE[0], seat + BESIDE[0]]);
    const legs = hips.map(([, thigh]) =>
      drawLimb(thigh, ROUND, detail, step, [thigh.reach.from, thigh.reach.from + BESIDE[1]]).rows);
    return readHumanHip(hips[0]![0].frame(seat).origin[1], [trunk.rows, legs[0]!], [legs.at(-1)!]);
  };
  const { sizes: hipSizes, value: acceptedHip } = fitHumanHipLayout(
    [body.hipCircumference, body.hipBreadth, body.buttockDepth],
    (fit) => {
      const built = layHip(fit);
      return { sizes: sizeHip(built.hips), value: built };
    },
    (drawn) => missHip("hipCircumference", body.hipCircumference, drawn),
  );
  const armNotes: IAutoMovieConstructionDiagnostic[][] = upper.map(() => []);
  const arms: readonly IHumanLimbTube[] = upper.map(({ own, drawing }, side) => {
    const armJoints: AutoMovieVector3Tuple[] = at(["leftShoulder", "leftUpperArm", "leftLowerArm", "leftHand"], own);
    return prepareHumanLimbTube(adaptArmForm(drawing?.arm ?? HUMAN_ARM_FORM, armJoints, body),
      armJoints, AHEAD, body, noteHumanGirths(armNotes[side]!, "arm"), undefined, true);
  });
  const laid: readonly IHip[] = acceptedHip.hips;
  notes.push(...acceptedHip.trunkNotes);
  missHumanHip(body, hipSizes, missHip);
  const { acrossBackShoulderWidth: across } = body;
  // The bones hold the shoulder points apart, so the skin of the back can only tell of another width.
  if (across !== undefined) {
    const { rows } = drawTrunk(laid.map(([trunk]) => trunk), detail, step, SHOULDERS.trunk);
    const drawn: number = arms.reduce((sum, arm) => sum + tapeHumanShoulders(rows, drawLimb(arm, ROUND, detail, step, [arm.reach.from, SHOULDERS.arm]).rows,
      [body.biacromialBreadth / 2, HUMAN_SHOULDER_DATUM_FORWARD * body.stature], body.cervicaleHeight) / arms.length, 0);
    if (Math.abs(drawn - across) > BACK_TAPE)
      noteHumanGirths(notes, "trunk")("acrossBackShoulderWidth", trunkForm.swellings.acromion!.place, across, drawn);
  }
  const hands = upper.map(({ own, drawing }, side) => {
    const told: IAutoMovieConstructionDiagnostic[] = [];
    const arm: IHumanLimbTube = arms[side]!;
    const { palm, digits } = sketchHumanHand(own, body, told, side ? fingers.right : fingers.left, drawing);
    return { told, digits, arm: { ...drawArm(arm, palm, detail, step, palmStep), half: arm.girdle } };
  });
  const feet = lower.map(({ own, drawing }, side) => {
    const told: IAutoMovieConstructionDiagnostic[] = [];
    const [, leg]: IHip = laid[side]!;
    const ankleY: number = leg.frame(2).origin[1];
    const shank: number = Math.max(1, leg.frame(1).origin[1] - ankleY);
    // Scale the sub-ankle dive and band to the person's actual ankle height so the buried
    // leg end always terminates inside the heel pad above the floor (y > 0).
    const heelSpan: number = Math.min(HUMAN_ANKLE_REACH.to - 2, Math.max(0.06, 0.8 * ankleY / shank));
    const ankleScale: number = heelSpan / (HUMAN_ANKLE_REACH.to - 2);
    const ankle: IHumanLimbTube = {
      ...leg,
      reach: {
        ...HUMAN_ANKLE_REACH,
        tip: 2 + (HUMAN_ANKLE_REACH.tip! - 2) * ankleScale,
        to: 2 + heelSpan,
        band: {
          ...HUMAN_ANKLE_REACH.band!,
          from: 2 + (HUMAN_ANKLE_REACH.band!.from - 2) * ankleScale,
          to: 2 + (HUMAN_ANKLE_REACH.band!.to - 2) * ankleScale,
        },
      },
      girdle: body.ankleCircumference / (2 * Math.PI),
      tipGirdle: body.ankleCircumference / (2 * Math.PI),
    };
    const { sole, parts } = sketchHumanFoot(own, body, ankle, told, drawing);
    return { told, parts, leg: { ...drawLeg(leg, ankle, sole, detail, step), half: leg.girdle } };
  });
  const trunks: readonly IHumanLimbTube[] = laid.map(([trunk]) => trunk);
  const trunk: ISketch = drawTrunk(trunks, detail, step);
  if (body.glutealFurrowHeight !== undefined)
    fitHumanHipProfiles(
      trunk.rows, feet.map(({ leg }, i) => ({ rows: leg.rows, joints: lower[i]!.legJoints })),
      body.glutealFurrowHeight, trunks[0]!.frame(seat).origin[1], way[1]![1], body,
    );
  const limbs = sides.map((_, side) => {
    const a = upper.length === 1 ? 0 : side;
    const b = lower.length === 1 ? 0 : side;
    const hand = hands[a]!;
    const foot = feet[b]!;
    const told = [...armNotes[a]!, ...acceptedHip.legNotes[b]!, ...hand.told, ...foot.told];
    notes.push(...told.map((note) => (side ? { ...note, node: `${note.node}.right` } : note)));
    return { arm: hand.arm, leg: foot.leg, ...hand.digits, ...foot.parts };
  });
  const neck: number = body.neckCircumference / (2 * Math.PI);
  // The heights, sagittal posture and section sizes also constrain the back tape.
  // Report their actual arc before the head joins, keeping the person's joints.
  if (body.backNeckToWaist !== undefined && body.waistHeight !== undefined) {
    const length: number = backArc(trunk, body.waistHeight, body.cervicaleHeight);
    if (Math.abs(length - body.backNeckToWaist) > BACK_TAPE)
      notes.push({
        node: "trunk", contract: "the measures that were asked for",
        detail: `backNeckToWaist on the trunk before the head joins is ${length.toFixed(2)} mm between the stated heights. The requested length is ${body.backNeckToWaist.toFixed(2)} mm.`,
      });
  }
  return {
    trunk,
    head: { ...seatHead(head, trunks[0]!, neck), half: neck },
    ...limbs[0], ...(limbs[1] && nameHumanRightParts(limbs[1])),
  };
}

type IHip = readonly [trunk: IHumanLimbTube, leg: IHumanLimbTube];

/** Clip each edge of the posterior midline to the waist and neck planes, including the closing edges. */
function backArc(trunk: ISketch, waist: number, neck: number): number {
  const bottom: number = Math.min(waist, neck);
  const top: number = Math.max(waist, neck);
  let length: number = 0;
  let from: AutoMovieVector3Tuple = trunk.start!;
  for (let i: number = 0; i <= trunk.rows.length; ++i) {
    const to: AutoMovieVector3Tuple = i === trunk.rows.length ? trunk.end! : trunk.rows[i]![0]!;
    const low: number = Math.min(from[1], to[1]);
    const high: number = Math.max(from[1], to[1]);
    if (high > bottom && low < top) {
      const share: number = high === low ? 1 : (Math.min(high, top) - Math.max(low, bottom)) / (high - low);
      length += share * V.norm(V.sub(to, from));
    }
    from = to;
  }
  return length;
}

/**
 * @param trunks The trunk as its left side dives, and in the mirror as its right side does where it differs.
 * @param range Places between which the trunk is drawn. Without it the whole trunk is.
 */
function drawTrunk(
  trunks: readonly IHumanLimbTube[],
  detail: number,
  step: number,
  range?: readonly [number, number],
): ISketch {
  const turns: number[] = Array.from({ length: HALF }, (_, i) => -90 + 180 * i / (HALF - 1));
  const rows: AutoMovieVector3Tuple[][] = placeHumanSketches(trunks[0]!, turns, step, range).map((place) => {
    const halves: AutoMovieVector3Tuple[][] = trunks.map((trunk) => turns.map((turn, i) => {
      const [x, y, z] = buryHumanEnd(trunk, place, turn);
      return [i === 0 || i === HALF - 1 ? 0 : x, y, z];
    }));
    const [left, right]: [AutoMovieVector3Tuple[], AutoMovieVector3Tuple[]] = [halves[0]!, halves.at(-1)!];
    // Both halves share the points on the midline.
    return [
      ...left.map((point, i) => (i === 0 || i === HALF - 1 ? meanOf([point, right[i]!]) : point)),
      ...right.slice(1, -1).reverse().map(([x, y, z]): AutoMovieVector3Tuple => [-x, y, z]),
    ];
  });
  return { detail, rows, start: dome(rows[0]!, rows[1]!), end: dome(rows.at(-1)!, rows.at(-2)!) };
}

/** Draw the arm, whose sketches go on into those of the palm. */
function drawArm(arm: IHumanLimbTube, palm: IHumanLimbTube, detail: number, step: number, palmStep: number): ISketch {
  const { from, to } = palm.reach;
  const rest: AutoMovieVector3Tuple[][] = placeHumanSketches(palm, ROUND, palmStep, [from, to - CLOSE])
    .map((place) => ROUND.map((turn) => palm.at(place, turn)));
  // The points go on in the directions of the first sketch of the palm.
  const { corners, rows, start } = drawLimb(arm, rest[0]!.map((point) => arm.bearing(point, arm.placeOf(point) ?? arm.reach.to).direction), detail, step);
  return { detail, corners, start, rows: [...rows, ...rest], end: meanOf(ROUND.map((turn) => palm.at(to, turn))) };
}

/**
 * @param turns Directions of the points of each sketch, in degrees.
 * @param range Places between which the limb is drawn. Without it the whole limb is.
 */
function drawLimb(limb: IHumanLimbTube, turns: readonly number[], detail: number, step: number, range?: readonly [number, number]): ISketch {
  const rows: AutoMovieVector3Tuple[][] = placeHumanSketches(limb, turns, step, range)
    .map((place) => turns.map((turn) => buryHumanEnd(limb, place, turn)));
  return { detail, rows, start: dome(rows[0]!, rows[1]!), end: dome(rows.at(-1)!, rows.at(-2)!) };
}

/** Draw the leg from the trunk to the foot, whose skin it passes into. */
function drawLeg(leg: IHumanLimbTube, ankle: IHumanLimbTube, sole: IHumanLimbTube, detail: number, step: number): ISketch & { rows: AutoMovieVector3Tuple[][] } {
  const rows: AutoMovieVector3Tuple[][] = placeHumanSketches(leg, ROUND, step, [leg.reach.from, ankle.reach.to]).map((place) => ROUND.map((turn) =>
    (place < ankle.reach.from ? buryHumanEnd(leg, place, turn) : layHumanLimbOnTrunk(ankle, sole, place, turn))));
  const rawEnd: AutoMovieVector3Tuple = dome(rows.at(-1)!, rows.at(-2)!);
  const heelFloor: number = 0.25 * sole.frame(0).origin[1];
  const end: AutoMovieVector3Tuple = [rawEnd[0], Math.max(heelFloor, rawEnd[1]), rawEnd[2]];
  return { detail, rows, start: dome(rows[0]!, rows[1]!), end };
}

/** Point of a tube's own skin. At an end that lies in another body it dives without inverting past its bone. */
function buryHumanEnd(tube: IHumanLimbTube, place: number, turn: number): AutoMovieVector3Tuple {
  const bare: AutoMovieVector3Tuple = tube.at(place, turn);
  const { out } = tube.bearing(bare, place);
  const radial: number = V.dot(V.sub(bare, tube.frame(place).origin), out);
  const sink: number = Math.min(sinkHumanLimb(tube, place, turn), 0.65 * Math.max(0, radial));
  return V.add(bare, V.scale(out, -sink));
}

/** The head's root passes into the trunk's skin and leaves it while the trunk dives. Places count along the trunk. */
function seatHead(head: ISketch, trunk: IHumanLimbTube, girdle: number): ISketch {
  const { tip = HUMAN_HEAD_REACH.root, to } = trunk.reach;
  const { near, ...reach } = HUMAN_HEAD_REACH;
  const seat: Pick<IHumanLimbTube, "reach" | "girdle"> = { reach: { ...reach, to, band: { from: tip, to, near } }, girdle };
  return { ...head, rows: head.rows.map((row) => row.map((point) => {
    const place: number | null = trunk.placeOf(point);
    if (place === null || place >= to) return point;
    const { direction, out } = trunk.bearing(point, place);
    return V.add(point, V.scale(out, leanHumanLimb(seat, place, -trunk.over(point, place), 1) - sinkHumanLimb(seat, place, direction)));
  })) };
}

/** Point that closes the end of a loft beyond its last row. */
function dome(row: readonly AutoMovieVector3Tuple[], before: readonly AutoMovieVector3Tuple[]): AutoMovieVector3Tuple {
  const middle: AutoMovieVector3Tuple = meanOf(row);
  const size: number = row.reduce((sum, point) => sum + V.norm(V.sub(point, middle)), 0) / row.length;
  return V.add(middle, V.scale(V.unit(V.sub(middle, meanOf(before))) ?? [0, 0, 0], DOME * size));
}

function meanOf(points: readonly AutoMovieVector3Tuple[]): AutoMovieVector3Tuple {
  return V.scale(points.reduce<AutoMovieVector3Tuple>((sum, point) => V.add(sum, point), [0, 0, 0]), 1 / points.length);
}

/** Place the axillary station at the person's stated height along the humerus. */
function adaptArmForm(
  form: IHumanLimbForm,
  [, upperArm, lowerArm]: readonly AutoMovieVector3Tuple[],
  body: Partial<Pick<IAutoMovieHumanBodyMeasures, "axillaHeight">>,
): IHumanLimbForm {
  let changed: boolean = false;
  const stations: IHumanLimbForm.IStation[] = form.stations.map((st) => ({ ...st }));
  const dy: number = lowerArm![1] - upperArm![1];
  if (body.axillaHeight !== undefined && Math.abs(dy) >= 1) {
    const idx: number = stations.findIndex(
      ({ girth, place }) => place > 1 && place < 1.35 && girth.axillaryArmCircumference === 1 && Object.keys(girth).length === 1,
    );
    if (idx >= 0) {
      const target: number = Math.min(1.32, Math.max(1.06, 1 + (body.axillaHeight - upperArm![1]) / dy));
      if (Math.abs(target - stations[idx]!.place) > 1e-3) {
        stations[idx] = { ...stations[idx]!, place: target };
        changed = true;
      }
    }
  }
  return changed ? { ...form, stations } : form;
}

/**
 * Adapt a leg form's knee (`midpatellaHeight`), calf (`calfHeight`), and proximal thigh
 * stations to the person's stated landmark heights while keeping separated thighs clear
 * of the sagittal midline below `inseam` without inflating lateral `hipBreadth`.
 */
function adaptLegForm(
  form: IHumanLimbForm,
  [upperLeg, knee, ankle]: readonly AutoMovieVector3Tuple[],
  body: Pick<IAutoMovieHumanBodyMeasures, HumanLimbTape | "hipBreadth">
    & Partial<Pick<IAutoMovieHumanBodyMeasures, "calfHeight" | "inseam" | "midpatellaHeight" | "glutealFurrowHeight">>,
): IHumanLimbForm {
  const shank: number = Math.max(1, knee![1] - ankle![1]);
  const femur: number = Math.max(1, upperLeg![1] - knee![1]);
  const kneeStation: IHumanLimbForm.IStation | undefined = form.stations.find(
    ({ girth }) => girth.kneeCircumference === 1 && Object.keys(girth).length === 1,
  );
  let kneeShift: number = 0;
  if (body.midpatellaHeight !== undefined && kneeStation !== undefined) {
    const rawKneePlace: number = body.midpatellaHeight >= knee![1]
      ? 1 - (body.midpatellaHeight - knee![1]) / femur
      : 1 + (knee![1] - body.midpatellaHeight) / shank;
    kneeShift = Math.min(1.12, Math.max(0.94, rawKneePlace)) - kneeStation.place;
  }
  const calfStation: IHumanLimbForm.IStation | undefined = form.stations.find(
    ({ girth }) => girth.calfCircumference === 1 && Object.keys(girth).length === 1,
  );
  const calfShift: number = body.calfHeight !== undefined && calfStation !== undefined
    ? Math.min(1.65, Math.max(1.15, 1 + (knee![1] - body.calfHeight) / shank)) - calfStation.place
    : 0;
  const crotchY: number | null = body.inseam !== undefined ? ankle![1] + body.inseam : null;
  const rThigh: number = body.thighCircumference / (2 * Math.PI);
  // Keep medial thigh clearance strictly above the leg-pair union fillet radius (`0.0514 * leg.girdle`).
  const minClear: number = Math.max(0.055 * rThigh + 2, 0.012 * body.hipCircumference);
  const maxOuterX: number = 0.5 * body.hipBreadth - 1;
  let changed: boolean = calfShift !== 0 || kneeShift !== 0;
  const stations: IHumanLimbForm.IStation[] = form.stations.map((station) => {
    let next: IHumanLimbForm.IStation = station;
    if (kneeShift !== 0 && station === kneeStation)
      next = { ...next, place: station.place + kneeShift };
    if (calfShift !== 0 && station === calfStation)
      next = { ...next, place: station.place + calfShift };
    if (crotchY !== null && next.girth.thighCircumference === 1 && Object.keys(next.girth).length === 1) {
      const topY: number = Math.min(body.glutealFurrowHeight ?? crotchY, crotchY - 6);
      const targetPlace: number = Math.min(0.65, Math.max(next.place, (upperLeg![1] - topY) / femur));
      if (targetPlace > next.place + 1e-3) {
        next = { ...next, place: targetPlace };
        changed = true;
      }
    }
    if (crotchY !== null && next.girth.thighCircumference !== undefined && next.place > 0 && next.place < 1) {
      const yAt: number = upperLeg![1] - next.place * femur;
      const femurX: number = Math.abs(upperLeg![0] + next.place * (knee![0] - upperLeg![0]));
      if (yAt <= crotchY + 0.08 * femur) {
        let ratio: number = next.ratio;
        let halfBreadth: number = 2 * rThigh / (1 + ratio);
        const availHalf: number = 0.5 * (maxOuterX - minClear);
        if (availHalf > 10 && halfBreadth > availHalf) {
          const neededRatio: number = 2 * rThigh / availHalf - 1;
          ratio = Math.min(1.65, Math.max(ratio, neededRatio));
          halfBreadth = 2 * rThigh / (1 + ratio);
          next = { ...next, ratio };
          changed = true;
        }
        const medialX: number = femurX - next.side * rThigh - halfBreadth;
        if (medialX < minClear) {
          const maxShift: number = Math.max(0, (maxOuterX - (femurX - next.side * rThigh + halfBreadth)) / Math.max(1, rThigh));
          const wantedShift: number = (minClear - medialX) / Math.max(1, rThigh);
          const shift: number = Math.min(wantedShift, maxShift);
          if (shift > 1e-4) {
            next = { ...next, side: next.side - shift };
            changed = true;
          }
        }
      }
    }
    return next;
  });
  if (!changed) return form;
  if (calfShift === 0 && kneeShift === 0) return { ...form, stations };
  const swellings: Record<string, IHumanLimbForm.ISwelling> = {};
  for (const [name, swelling] of Object.entries(form.swellings)) {
    if (kneeShift !== 0 && swelling.place >= 0.95 && swelling.place <= 1.10) {
      swellings[name] = { ...swelling, place: swelling.place + kneeShift };
    } else if (calfShift !== 0 && swelling.place >= 1.15 && swelling.place <= 1.55) {
      swellings[name] = { ...swelling, place: swelling.place + calfShift };
    } else {
      swellings[name] = swelling;
    }
  }
  return { ...form, stations, swellings };
}
