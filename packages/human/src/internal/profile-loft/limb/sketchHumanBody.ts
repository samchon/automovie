import {
  type AutoMovieGeometryLoftAssembly,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic, IAutoMovieHumanBodyMeasures, IAutoMovieHumanFingerGirths, IAutoMovieHumanPair,
} from "@automovie/interface";

import { humanAcromionForward } from "../../arm/shoulder-datum/humanAcromionForward";
import { HUMAN_MEASURE_PLANES } from "../../measure-landmarks/HUMAN_MEASURE_PLANES";
import type { IHumanMeasureStance } from "../../measure-landmarks/IHumanMeasureStance";
import type { IHumanSkinForms } from "../IHumanSkinForms";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { matchHumanSides } from "../matchHumanSides";
import { nameHumanRightParts } from "../nameHumanRightParts";
import { noteHumanGirths } from "../noteHumanGirths";
import { readHumanJoint } from "../readHumanJoint";
import { reflectHumanJoints } from "../reflectHumanJoints";
import { HUMAN_ANKLE_REACH } from "./HUMAN_ANKLE_REACH";
import { HUMAN_ARM_FORM } from "./HUMAN_ARM_FORM";
import { HUMAN_LEG_FORM } from "./HUMAN_LEG_FORM";
import type { HumanLimbTape } from "./HumanLimbTape";
import type { IHumanFold } from "./IHumanFold";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import type { IHumanTrunk } from "./IHumanTrunk";
import { broadenHumanElbow } from "./broadenHumanElbow";
import { layHumanLimbOnTrunk } from "./layHumanLimbOnTrunk";
import { layHumanShoulder } from "./layHumanShoulder";
import { layHumanThigh } from "./layHumanThigh";
import { leadHumanShin } from "./leadHumanShin";
import { padHumanStation } from "./padHumanStation";
import { partHumanLegs } from "./partHumanLegs";
import { placeHumanHeight } from "./placeHumanHeight";
import { placeHumanSketches } from "./placeHumanSketches";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";
import { seatHumanHead } from "./seatHumanHead";
import { shapeHumanFold } from "./shapeHumanFold";
import { sinkHumanLimb } from "./sinkHumanLimb";
import { sketchHumanFoot } from "./sketchHumanFoot";
import { sketchHumanHand } from "./sketchHumanHand";
import { tapeHumanShoulders } from "./tapeHumanShoulders";
import { turnHumanMedian } from "./turnHumanMedian";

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
/** Own: the last sketch of the arm lies this share of the forearm before the first of the palm, as far as two sketches of the palm lie apart. */
const BEFORE_PALM: number = 0.02;
/** The palm's end closes in a point this share of its bone after the last sketch. */
const CLOSE: number = 0.004;

/** The point that closes an end lies this share of the end's radius beyond it. */
const DOME: number = 0.35;

/** Places of the trunk and arm crossed by the shoulder tape, with room at both ends. */
const SHOULDERS: { readonly trunk: readonly [number, number]; readonly arm: number } = { trunk: [2.2, 3.4], arm: 1.5 };
/** Two tapes over the back that agree to a millimetre are the same to a tailor. */
const BACK_TAPE: number = 1;

/**
 * Mean radius of a neck that carries no more flesh than an average woman's, against the stature. It measures the join of the
 * neck with the head, whose crease grows with the person and not with the fat round the neck. ESTIMATE: hers is 49.2 mm on 1629.
 */
const NECK: number = 0.0302;
/** The dive of an end keeps this share of its way to the bone. The trunk's end lies wholly inside the head, where it may close farther. */
const KEPT: { readonly limb: number; readonly trunk: number } = { limb: 0.25, trunk: 0.1 };

/** The floor of the trunk reaches this share of a thigh's mean radius into each thigh, as wide as `HUMAN_SKIN_ASSEMBLY` joins the two. */
const FLOOR: number = 0.1836;

/** The front axis of the trunk and of every limb starts straight ahead. */
const AHEAD: AutoMovieVector3Tuple = [0, 0, 1];

/**
 * Draw the trunk, an arm with its hand and a leg with its foot of one person from
 * the girths, and join them and the head.
 *
 * The trunk, the arm and the leg are whole bodies that lie in each other. Each has
 * its own skin up to where it dives under the other, and their join rounds the
 * line where they cross. The hip is one section of both: at the seat the thighs are
 * the halves of the trunk, and below it the trunk is only the floor between them.
 *
 * Every limb is drawn as a left one. Where the joints of the right side are no
 * reflections of the left ones, or its fingers have other girths, its limbs are drawn once more in the mirror.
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
    HumanLimbTape | "acrossBackShoulderWidth" | "biacromialBreadth" | "cervicaleForward" | "cervicaleHeight" | "elbowBreadth" | "stature">
    & Partial<Pick<IAutoMovieHumanBodyMeasures, "sex" | "calfHeight" | "inseam" | "midpatellaHeight" | "axillaHeight" | "acromialHeight" | "bideltoidBreadth" | "waistHeight" | "backNeckToWaist" | "glutealFurrowHeight" | "wristSkinBreadth" | "wristDepth" | "thumbBreadth" | "heelBreadth">>,
  { form: trunkForm, tube: trunk }: IHumanTrunk, head: ISketch, notes: IAutoMovieConstructionDiagnostic[] = [], fingers: IAutoMovieHumanPair<IAutoMovieHumanFingerGirths> = { left: {}, right: {} },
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
  // The trunk and both thighs share the greatest section of the hip.
  const level: number = trunk.frame(trunkForm.hip!.seat).origin[1];
  const legNotes: IAutoMovieConstructionDiagnostic[][] = lower.map(() => []);
  const legs: readonly IFitted[] = lower.map(({ legJoints, drawing }, side) => {
    const { reach, ...form }: IHumanLimbForm = adaptLegForm(drawing?.leg ?? HUMAN_LEG_FORM, legJoints, body);
    const root: number = placeHumanHeight(legJoints, level) ?? reach.root;
    const [tape, , free]: IHumanLimbForm["stations"] = form.stations;
    const [seat, bone]: AutoMovieVector3Tuple[] = [root, tape!.place].map((place) => V.add(legJoints[0]!, V.scale(V.sub(legJoints[1]!, legJoints[0]!), place)));
    const plane: ReturnType<typeof partHumanLegs> = partHumanLegs(body.thighCircumference, bone![1], legJoints[0]!, legJoints[2]!);
    const fold: IHumanFold = shapeHumanFold(trunk, seat!, plane(bone![1]), seat![1] - bone![1], body.thighCircumference);
    /** The thigh's own section with the sides that the hip and the fold give it. Inside it goes as far past the plane as they lie flat on it. */
    const lay = (
      place: number, [left, height, ahead]: AutoMovieVector3Tuple, { outside, front, back, flat }: IHumanFold["seat"], median?: IHumanLimbForm.IStation["median"],
    ): IHumanLimbForm.IStation => {
      const ratio: number = tape!.ratio * (front - back) / outside;
      const clear: number = plane(height);
      const past: number = Math.max(0, 2 * body.thighCircumference / (Math.PI * (1 + ratio)) - (outside - clear));
      return { ...tape!, place, ratio, beside: left - clear + flat * past, outside: outside - left, median: { ...median, front: front - ahead } };
    };
    // It has the size of the fold, into which it passes there, and that of the hip tells it how the skin runs on.
    const stations: IHumanLimbForm.IStation[] = [
      lay(root, seat!, fold.seat, { behind: fold.seat.back - seat![2] }), lay(tape!.place, bone!, fold), ...form.stations.slice(1),
    ];
    const thigh: IHumanLimbTube = prepareHumanLimbTube({ ...form, stations, reach: { ...reach, root, from: root + reach.from - reach.root } },
      legJoints, AHEAD, body, noteHumanGirths(legNotes[side]!, "leg"), undefined, true);
    return { tube: layHumanThigh(thigh, trunk, fold, [root, tape!.place, free!.place], plane), tapes: stations.map(({ place }) => place), clear: fold.clear };
  });
  const bodyScale: number = Math.min(1.15, Math.max(0.65, body.stature / BODY_SCALE_REF));
  const detail: number = DETAIL * bodyScale;
  const step: number = STEP * Math.min(1, bodyScale);
  const palmStep: number = PALM_STEP * Math.min(1, bodyScale);
  const armNotes: IAutoMovieConstructionDiagnostic[][] = upper.map(() => []);
  const arms: readonly IHumanLimbTube[] = upper.map(({ own, drawing }, side) => {
    const armJoints: AutoMovieVector3Tuple[] = at(["leftShoulder", "leftUpperArm", "leftLowerArm", "leftHand"], own);
    return prepareHumanLimbTube(layHumanShoulder(drawing?.arm ?? HUMAN_ARM_FORM, armJoints, body),
      armJoints, AHEAD, { ...body, elbowSkinBreadth: broadenHumanElbow(body.elbowCircumference, body.elbowBreadth) },
      noteHumanGirths(armNotes[side]!, "arm"), undefined, true);
  });
  const { acrossBackShoulderWidth: across } = body;
  // The bones hold the shoulder points apart, so the skin of the back can only tell of another width.
  if (across !== undefined) {
    const { rows } = drawTrunk(trunk, detail, step, SHOULDERS.trunk);
    const drawn: number = arms.reduce((sum, arm) => sum + tapeHumanShoulders(rows, drawLimb(arm, ROUND, detail, step, [arm.reach.from, SHOULDERS.arm]).rows,
      [body.biacromialBreadth / 2, humanAcromionForward(body)], body.cervicaleHeight) / arms.length, 0);
    if (Math.abs(drawn - across) > BACK_TAPE)
      noteHumanGirths(notes, "trunk")("acrossBackShoulderWidth", trunkForm.stations.find(({ level }) => level === "suprasternale")!.place, across, drawn);
  }
  const hands = upper.map(({ own, drawing }, side) => {
    const told: IAutoMovieConstructionDiagnostic[] = [];
    const arm: IHumanLimbTube = arms[side]!;
    const { palm, digits } = sketchHumanHand(own, body, told, side ? fingers.right : fingers.left, drawing, arm);
    return { told, digits, arm: { ...drawArm(arm, palm, detail, step, palmStep), half: arm.girdle } };
  });
  const feet = lower.map(({ own, drawing }, side) => {
    const told: IAutoMovieConstructionDiagnostic[] = [];
    const { tube: leg, tapes }: IFitted = legs[side]!;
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
    return { told, parts, leg: { ...drawLeg(leg, tapes, ankle, sole, detail, step), half: leg.girdle } };
  });
  // A straight line between two sketches would cut off the tapes of the waist, the chest and the breasts, and the angles in which
  // the throat meets the breastbone and the nape the back.
  const held: number[] = [
    ...trunkForm.stations.flatMap(({ place, corner, section }) => (corner || section ? [place] : [])), ...(trunkForm.breast ? [trunkForm.breast.place] : []),
  ].sort((a, b) => a - b);
  // The end of the trunk lies in both thighs. An end narrower than the gap between them would hang there as a blade along their sides.
  const floor: number = legs[0]!.clear + FLOOR * legs[0]!.tube.girdle;
  const drawn: ISketch = drawTrunk(trunk, detail, step, undefined, held, floor);
  const torso: ISketch = { ...drawn, turns: turnHumanMedian(trunkForm.stations, drawn.places!, HALF) };
  const limbs = sides.map((_, side) => {
    const a = upper.length === 1 ? 0 : side;
    const b = lower.length === 1 ? 0 : side;
    const hand = hands[a]!;
    const foot = feet[b]!;
    const told = [...armNotes[a]!, ...legNotes[b]!, ...hand.told, ...foot.told];
    notes.push(...told.map((note) => (side ? { ...note, node: `${note.node}.right` } : note)));
    return { arm: hand.arm, leg: foot.leg, ...hand.digits, ...foot.parts };
  });
  const neck: number = body.neckCircumference / (2 * Math.PI);
  // The heights, sagittal posture and section sizes also constrain the back tape.
  // Report their actual arc before the head joins, keeping the person's joints.
  if (body.backNeckToWaist !== undefined && body.waistHeight !== undefined) {
    const length: number = backArc(torso, body.waistHeight, body.cervicaleHeight);
    if (Math.abs(length - body.backNeckToWaist) > BACK_TAPE)
      notes.push({
        node: "trunk", contract: "the measures that were asked for",
        detail: `backNeckToWaist on the trunk before the head joins is ${length.toFixed(2)} mm between the stated heights. The requested length is ${body.backNeckToWaist.toFixed(2)} mm.`,
      });
  }
  return {
    trunk: torso,
    head: { ...seatHumanHead(head, trunk, neck, NECK * body.stature), half: NECK * body.stature },
    ...limbs[0], ...(limbs[1] && nameHumanRightParts(limbs[1])),
  };
}

/** A limb with the places of its tapes, on each of which a sketch lies. */
interface IFitted {
  readonly tube: IHumanLimbTube;
  readonly tapes: readonly number[];
  /** Way from the middle of the body to the thigh at its tape. */
  readonly clear: number;
}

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
 * @param range Places between which the trunk is drawn. Without it the whole trunk is.
 * @param held Places from the hip upwards at which the whole trunk has a sketch of its own.
 * @param floor Way from the middle at which the sides of the lower end stop to dive.
 */
function drawTrunk(
  trunk: IHumanLimbTube, detail: number, step: number, range?: readonly [number, number], held: readonly number[] = [], floor: number = 0,
): ISketch {
  const turns: number[] = Array.from({ length: HALF }, (_, i) => -90 + 180 * i / (HALF - 1));
  const { from, to, root } = trunk.reach;
  const places: readonly number[] = range ? placeHumanSketches(trunk, turns, step, range) : placeAcross(trunk, turns, step, [from, to], [root, ...held]);
  const rows: AutoMovieVector3Tuple[][] = places.map((place) => {
    const left: AutoMovieVector3Tuple[] = turns.map((turn, i) => {
      const [x, y, z]: AutoMovieVector3Tuple = buryHumanEnd(trunk, place, turn, KEPT.trunk, place < root ? floor : 0);
      return [i === 0 || i === HALF - 1 ? 0 : x, y, z];
    });
    return [...left, ...left.slice(1, -1).reverse().map(([x, y, z]): AutoMovieVector3Tuple => [-x, y, z])];
  });
  // The floor closes at the crotch.
  const crotch: number | undefined = range ? undefined : trunk.reach.round?.[0]?.to;
  return {
    detail, rows, places, end: dome(rows.at(-1)!, rows.at(-2)!),
    start: crotch === undefined ? dome(rows[0]!, rows[1]!) : trunk.at(crotch, 0),
  };
}

/** Draw the arm, whose sketches go on into those of the palm. */
function drawArm(arm: IHumanLimbTube, palm: IHumanLimbTube, detail: number, step: number, palmStep: number): ISketch {
  const { from, to } = palm.reach;
  const after: readonly number[] = placeHumanSketches(palm, ROUND, palmStep, [from, to - CLOSE]);
  const rest: AutoMovieVector3Tuple[][] = after.map((place) => ROUND.map((turn) => palm.at(place, turn)));
  // The arm goes on under the palm, which follows its skin there. Its own sketches end before those of the palm.
  const wrist: readonly (number | null)[] = rest[0]!.map((point) => arm.placeOf(point));
  const end: number = Math.min(arm.reach.to, ...wrist.flatMap((place) => (place === null ? [] : [place - BEFORE_PALM])));
  // The points go on in the directions of the first sketch of the palm.
  const { corners, rows, places, start } = drawLimb(arm, rest[0]!.map((point, i) => arm.bearing(point, wrist[i] ?? arm.reach.to).direction), detail, step, [arm.reach.from, end]);
  return {
    detail, corners, start, rows: [...rows, ...rest], end: meanOf(ROUND.map((turn) => palm.at(to, turn))),
    // Those of the palm go on behind the farthest place that the arm can have, so they rise on everybody.
    places: [...places, ...after.map((place) => arm.reach.to + BEFORE_PALM + place - from)],
  };
}

/**
 * @param turns Directions of the points of each sketch, in degrees.
 * @param range Places between which the limb is drawn. Without it the whole limb is.
 */
function drawLimb(
  limb: IHumanLimbTube, turns: readonly number[], detail: number, step: number, range?: readonly [number, number],
): ISketch & { readonly places: readonly number[] } {
  const places: readonly number[] = placeHumanSketches(limb, turns, step, range);
  const rows: AutoMovieVector3Tuple[][] = places.map((place) => turns.map((turn) => buryHumanEnd(limb, place, turn)));
  return { detail, rows, places, start: dome(rows[0]!, rows[1]!), end: dome(rows.at(-1)!, rows.at(-2)!) };
}

/**
 * Places of the sketches with one on each tape. The straight line between two sketches passes a
 * section that is greater or less than both, and the tape there would not be the one that was fitted.
 */
function placeAcross(
  tube: IHumanLimbTube, turns: readonly number[], step: number, [from, to]: readonly [number, number], tapes: readonly number[],
): number[] {
  const ends: number[] = [from, ...tapes.filter((place) => place > from && place < to), to];
  return [from, ...ends.slice(1).flatMap((end, i) => placeHumanSketches(tube, turns, step, [ends[i]!, end]).slice(1))];
}

/** Draw the leg, which begins under the trunk's skin, into that of the foot. */
function drawLeg(
  leg: IHumanLimbTube, tapes: readonly number[], ankle: IHumanLimbTube, sole: IHumanLimbTube, detail: number, step: number,
): ISketch & { rows: AutoMovieVector3Tuple[][] } {
  const places: readonly number[] = placeAcross(leg, ROUND, step, [leg.reach.from, ankle.reach.to], tapes);
  const rows: AutoMovieVector3Tuple[][] = places.map((place) => ROUND.map((turn) =>
    (place < ankle.reach.from ? buryHumanEnd(leg, place, turn) : layHumanLimbOnTrunk(ankle, sole, place, turn))));
  const rawEnd: AutoMovieVector3Tuple = dome(rows.at(-1)!, rows.at(-2)!);
  const heelFloor: number = 0.25 * sole.frame(0).origin[1];
  const end: AutoMovieVector3Tuple = [rawEnd[0], Math.max(heelFloor, rawEnd[1]), rawEnd[2]];
  return { detail, rows, places, start: dome(rows[0]!, rows[1]!), end };
}

/**
 * Point of a tube's own skin. At an end that lies in another body it dives without inverting past its bone.
 *
 * @param aside Way from the middle of the body, to the left, that the dive leaves.
 */
function buryHumanEnd(tube: IHumanLimbTube, place: number, turn: number, kept: number = KEPT.limb, aside: number = 0): AutoMovieVector3Tuple {
  const bare: AutoMovieVector3Tuple = tube.at(place, turn);
  const { out } = tube.bearing(bare, place);
  const radial: number = V.dot(V.sub(bare, tube.frame(place).origin), out);
  const room: number = aside > 0 && out[0] > 0 ? Math.max(0, bare[0] - aside) / out[0] : Infinity;
  const sink: number = Math.min(sinkHumanLimb(tube, place, turn), (1 - kept) * Math.max(0, radial), room);
  return V.add(bare, V.scale(out, -sink));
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

/**
 * Take the tapes of the knee, the calf and the thigh to the person's stated heights, lay the
 * person's flesh round the bones, and give the leg the plane that parts it from the other one.
 */
function adaptLegForm(
  form: IHumanLimbForm,
  [upperLeg, knee, ankle]: readonly AutoMovieVector3Tuple[],
  body: Pick<IAutoMovieHumanBodyMeasures, HumanLimbTape | "stature">
    & Partial<Pick<IAutoMovieHumanBodyMeasures, "sex" | "calfHeight" | "inseam" | "midpatellaHeight" | "glutealFurrowHeight">>,
): IHumanLimbForm {
  const stance: IHumanMeasureStance = { joints: { leftUpperLeg: upperLeg!, leftLowerLeg: knee!, leftFoot: ankle! } };
  const placeOf = (height: number): number | null => placeHumanHeight([upperLeg!, knee!, ankle!], height);
  const kneeStation: IHumanLimbForm.IStation | undefined = form.stations.find(
    ({ girth }) => girth.kneeCircumference === 1 && Object.keys(girth).length === 1,
  );
  const { inseam, midpatellaHeight, glutealFurrowHeight = Infinity } = body;
  const kneePlace: number | null = midpatellaHeight === undefined ? null : placeOf(HUMAN_MEASURE_PLANES.kneeCircumference(stance, { midpatellaHeight }).point[1]);
  const kneeShift: number = kneePlace !== null && kneeStation !== undefined
    ? Math.min(1.12, Math.max(0.94, kneePlace)) - kneeStation.place
    : 0;
  const calfStation: IHumanLimbForm.IStation | undefined = form.stations.find(
    ({ girth }) => girth.calfCircumference === 1 && Object.keys(girth).length === 1,
  );
  const calfPlace: number | null = body.calfHeight === undefined ? null : placeOf(body.calfHeight);
  const calfShift: number = calfPlace !== null && calfStation !== undefined
    ? Math.min(1.65, Math.max(1.15, calfPlace)) - calfStation.place
    : 0;
  const [upper, lower]: (IHumanLimbForm.IStation | undefined)[] = [
    form.stations.find(({ girth }) => girth.thighCircumference !== undefined), form.stations.find(({ girth }) => girth.lowerThighCircumference === 1),
  ];
  const tape: number = (inseam === undefined ? null
    : placeOf(HUMAN_MEASURE_PLANES.thighCircumference(stance, { glutealFurrowHeight, inseam }).point[1])) ?? upper!.place;
  // Each leg ends at a plane beside the middle.
  const plane: ReturnType<typeof partHumanLegs> =
    partHumanLegs(body.thighCircumference, upperLeg![1] + tape * (knee![1] - upperLeg![1]), upperLeg!, ankle!);
  const { tibialTuberosity: tuberosity } = form.swellings;
  const laid: IHumanLimbForm.IStation[] = form.stations.map((station) => {
    let next: IHumanLimbForm.IStation = padHumanStation(station, body);
    // The tape above the knee lies on the upper border of the same kneecap.
    if (kneeShift !== 0 && (station === kneeStation || station === lower))
      next = { ...next, place: station.place + kneeShift };
    // The girths on both sides of the calf go with it. One nearer to the tuberosity keeps its share of the way between the two.
    if (station.girth.calfCircumference !== undefined) {
      const share: number = tuberosity ? (station.place - tuberosity.place) / (calfStation!.place - tuberosity.place) : 1;
      next = { ...next, place: station.place + (share < 1 / 2 ? (1 - share) * kneeShift + share * calfShift : calfShift) };
    }
    // A girth between both tapes of the thigh keeps its share of the way between them.
    if (station.girth.thighCircumference !== undefined)
      next = { ...next, place: lower!.place + kneeShift - (lower!.place - station.place) * (lower!.place + kneeShift - tape) / (lower!.place - upper!.place) };
    return next;
  });
  const stations: IHumanLimbForm.IStation[] = tuberosity ? leadHumanShin(laid, tuberosity.place + kneeShift, body) : laid;
  const reach: IHumanLimbForm.IReach = { ...form.reach, wall: [upperLeg!, knee!, ankle!].map(([x, y]) => x - plane(y)) };
  if (calfShift === 0 && kneeShift === 0) return { ...form, stations, reach };
  const swellings: Record<string, IHumanLimbForm.ISwelling> = {};
  for (const [name, swelling] of Object.entries(form.swellings)) {
    if (kneeShift !== 0 && swelling.place >= 0.95 && swelling.place < 1.15) {
      swellings[name] = { ...swelling, place: swelling.place + kneeShift };
    } else if (calfShift !== 0 && swelling.place >= 1.15 && swelling.place <= 1.55) {
      swellings[name] = { ...swelling, place: swelling.place + calfShift };
    } else {
      swellings[name] = swelling;
    }
  }
  return { ...form, stations, swellings, reach };
}
