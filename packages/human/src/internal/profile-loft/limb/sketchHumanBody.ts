import {
  AutoMovieGeometryMath,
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
import { HUMAN_TRUNK_FORM } from "./HUMAN_TRUNK_FORM";
import type { HumanHipSizes } from "./HumanHipSizes";
import type { HumanLimbTape } from "./HumanLimbTape";
import type { IHumanHipFit } from "./IHumanHipFit";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { fitHumanHipLayout } from "./fitHumanHipLayout";
import { fitHumanHipProfiles } from "./fitHumanHipProfiles";
import { formHumanHip } from "./formHumanHip";
import { frameHumanLimb } from "./frameHumanLimb";
import { layHumanLimbOnTrunk } from "./layHumanLimbOnTrunk";
import { layHumanTrunkWay } from "./layHumanTrunkWay";
import { leanHumanLimb } from "./leanHumanLimb";
import { measureHumanLimb } from "./measureHumanLimb";
import { missHumanHip } from "./missHumanHip";
import { placeHumanNeckMiddle } from "./placeHumanNeckMiddle";
import { placeHumanSketches } from "./placeHumanSketches";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";
import { readHumanHip } from "./readHumanHip";
import { shapeHumanLimb } from "./shapeHumanLimb";
import { sinkHumanLimb } from "./sinkHumanLimb";
import { sketchHumanFoot } from "./sketchHumanFoot";
import { sketchHumanHand } from "./sketchHumanHand";
import { tapeHumanShoulders } from "./tapeHumanShoulders";
import { tapeHumanSkin } from "./tapeHumanSkin";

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
 * @param head The head on the person.
 * @param notes Takes what the body does not reach.
 * @param fingers The girths that were taken of single fingers.
 * @returns All parts by name, with a right limb that differs as `<name>.right`. The root of the head lies on the trunk's skin.
 */
export function sketchHumanBody(
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>, body: Pick<IAutoMovieHumanBodyMeasures,
    HumanLimbTape | "highHipCircumference" | "hipBreadth" | "buttockDepth" | "acrossBackShoulderWidth" | "biacromialBreadth" | "cervicaleHeight" | "stature" | "lordoticAngle" | "kyphoticAngle">
    & Partial<Pick<IAutoMovieHumanBodyMeasures, "calfHeight" | "inseam" | "midpatellaHeight" | "axillaHeight" | "waistHeight" | "backNeckToWaist" | "glutealFurrowHeight" | "sideNeckPointHeight" | "suprasternaleHeight" | "wristSkinBreadth" | "wristDepth" | "thumbBreadth" | "heelBreadth">>,
  head: ISketch, notes: IAutoMovieConstructionDiagnostic[] = [], fingers: IAutoMovieHumanPair<IAutoMovieHumanFingerGirths> = { left: {}, right: {} },
  forms?: Omit<IHumanSkinForms, "head" | "ear">,
  rightForms?: Omit<IHumanSkinForms, "head" | "ear">,
): Readonly<Record<string, IHumanSkinSketch>> {
  const baseTrunkForm = forms?.trunk ?? HUMAN_TRUNK_FORM;
  const at = (names: readonly string[], own: typeof joints = joints): AutoMovieVector3Tuple[] => names.map((name) => readHumanJoint(own, name));
  const [hips, neckRoot, atlas, leftFoot]: AutoMovieVector3Tuple[] = at(["hips", "neck", "atlas", "leftFoot"]);
  const way: AutoMovieVector3Tuple[] = [...layHumanTrunkWay(hips!, neckRoot!), placeHumanNeckMiddle(neckRoot!, atlas!)];
  const trunkForm: IHumanLimbForm = adaptTrunkForm(baseTrunkForm, way, leftFoot![1], body);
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

/** The head's root passes into the trunk's skin. Places count along the trunk. */
function seatHead(head: ISketch, trunk: IHumanLimbTube, girdle: number): ISketch {
  const seat: Pick<IHumanLimbTube, "reach" | "girdle"> = { reach: HUMAN_HEAD_REACH, girdle };
  return { ...head, rows: head.rows.map((row) => row.map((point) => {
    const place: number | null = trunk.placeOf(point);
    if (place === null || place >= HUMAN_HEAD_REACH.to) return point;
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

/** Convert a vertical height along a monotonically ascending polyline `way` to its fractional bone place. */
function wayPlaceAtY(way: readonly AutoMovieVector3Tuple[], y: number): number {
  if (y <= way[0]![1]) {
    const dy: number = Math.max(1, way[1]![1] - way[0]![1]);
    return (y - way[0]![1]) / dy;
  }
  for (let i: number = 0; i + 1 < way.length; ++i) {
    const y0: number = way[i]![1];
    const y1: number = way[i + 1]![1];
    if (y <= y1 || i + 2 === way.length) {
      const dy: number = Math.max(1, y1 - y0);
      return i + (y - y0) / dy;
    }
  }
  return way.length - 1;
}

/** Measure the two-half-plane ISO 8559-1 5.3.3 neck-base saddle perimeter directly on a trunk skin evaluator. */
function measureTrunkNeckBaseSaddle(
  at: (place: number, direction: number) => AutoMovieVector3Tuple,
  way: readonly AutoMovieVector3Tuple[],
  cervicaleY: number,
  sideNeckY: number,
  suprasternaleY: number,
): number {
  const pSide: number = wayPlaceAtY(way, sideNeckY);
  const pBack: number = wayPlaceAtY(way, cervicaleY);
  const pFront: number = wayPlaceAtY(way, suprasternaleY);
  const neckBack: AutoMovieVector3Tuple = at(pBack, -90);
  const neckFront: AutoMovieVector3Tuple = at(pFront, 90);
  let neckLeft: AutoMovieVector3Tuple = at(pSide, 0);
  for (let i: number = 0; i < 36; ++i) {
    const p: AutoMovieVector3Tuple = at(pSide, i * 10);
    if (p[0] > neckLeft[0]) neckLeft = p;
  }
  const neckRight: AutoMovieVector3Tuple = [-neckLeft[0], neckLeft[1], neckLeft[2]];
  const sideMid: AutoMovieVector3Tuple = [0, neckLeft[1], neckLeft[2]];
  const sideHalf: number = Math.abs(neckLeft[0]);

  const halfArc = (from: AutoMovieVector3Tuple, to: AutoMovieVector3Tuple, pFrom: number, pTo: number, frontSide: boolean): number => {
    const delta: AutoMovieVector3Tuple = V.sub(to, from);
    const reach: number = V.norm(delta);
    if (reach <= 1e-6) return 2 * V.norm(V.sub(neckLeft, from));
    const frontAxis: AutoMovieVector3Tuple = V.scale(delta, 1 / reach);
    const upAxis: AutoMovieVector3Tuple = V.unit(V.cross(frontAxis, [1, 0, 0])) ?? [0, 1, 0];
    const pts: (readonly [number, number])[] = [];
    const push3 = (p: AutoMovieVector3Tuple): void => {
      const rel: AutoMovieVector3Tuple = V.sub(p, from);
      pts.push([p[0], V.dot(rel, frontAxis)]);
    };
    push3(from);
    push3(to);
    push3(neckLeft);
    push3(neckRight);
    const pLo: number = Math.min(pFrom, pTo);
    const pHi: number = Math.max(pFrom, pTo);
    const steps: number = 12;
    const degLo: number = frontSide ? 0 : -180;
    const degHi: number = frontSide ? 180 : 0;
    for (let s: number = 0; s <= steps; ++s) {
      const place: number = pLo + (pHi - pLo) * s / steps;
      for (let d: number = 0; d <= 18; ++d) {
        const deg: number = degLo + (degHi - degLo) * d / 18;
        const p: AutoMovieVector3Tuple = at(place, deg);
        const rel: AutoMovieVector3Tuple = V.sub(p, from);
        const offPlane: number = Math.abs(V.dot(rel, upAxis));
        const along: number = V.dot(rel, frontAxis);
        if (offPlane <= 8 && Math.abs(p[0]) <= sideHalf + 1e-6 && along >= -1e-6 && along <= reach + 1e-6) {
          pts.push([p[0], along]);
        }
      }
    }
    // Perimeter of the 2D convex hull minus the projected chord between neckLeft and neckRight.
    const sorted: (readonly [number, number])[] = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cross2 = (o: readonly [number, number], a: readonly [number, number], b: readonly [number, number]): number =>
      (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lower: (readonly [number, number])[] = [];
    for (const p of sorted) {
      while (lower.length >= 2 && cross2(lower[lower.length - 2]!, lower[lower.length - 1]!, p) <= 0) lower.pop();
      lower.push(p);
    }
    const upper: (readonly [number, number])[] = [];
    for (let i: number = sorted.length - 1; i >= 0; --i) {
      const p: readonly [number, number] = sorted[i]!;
      while (upper.length >= 2 && cross2(upper[upper.length - 2]!, upper[upper.length - 1]!, p) <= 0) upper.pop();
      upper.push(p);
    }
    const hull: (readonly [number, number])[] = [...lower.slice(0, -1), ...upper.slice(0, -1)];
    let perim: number = 0;
    for (let i: number = 0; i < hull.length; ++i) {
      const a: readonly [number, number] = hull[i]!;
      const b: readonly [number, number] = hull[(i + 1) % hull.length]!;
      perim += AutoMovieGeometryMath.hypot(b[0] - a[0], b[1] - a[1]);
    }
    return perim - 2 * sideHalf;
  };

  return halfArc(neckBack, sideMid, pBack, pSide, false) + halfArc(sideMid, neckFront, pSide, pFront, true);
}

/**
 * Adapt a trunk form to the person's stated crotch height (`inseam`), high-hip midpoint,
 * and ISO 8559-1 5.3.3 neck-base saddle circumference so every trunk landmark lands at
 * the person's actual anatomical height rather than a single reference person's stations.
 */
function adaptTrunkForm(
  form: IHumanLimbForm,
  way: readonly AutoMovieVector3Tuple[],
  ankleY: number,
  body: Pick<IAutoMovieHumanBodyMeasures, HumanLimbTape | "highHipCircumference" | "hipBreadth" | "buttockDepth" | "cervicaleHeight" | "stature" | "lordoticAngle" | "kyphoticAngle">
    & Partial<Pick<IAutoMovieHumanBodyMeasures, "inseam" | "waistHeight" | "sideNeckPointHeight" | "suprasternaleHeight">>,
): IHumanLimbForm {
  const stations: IHumanLimbForm.IStation[] = form.stations.map((s) => ({ ...s }));
  let reach: IHumanLimbForm.IReach = { ...form.reach };
  let changed: boolean = false;

  // 1. Taper the trunk's lower pelvic floor smoothly to `ankleY + inseam` via `reach.round`
  // so `inseam` stays accurate without a blunt horizontal shelf or spline-station compression.
  if (body.inseam !== undefined && stations.length >= 3) {
    const crotchY: number = ankleY + body.inseam;
    const hipsY: number = way[0]![1];
    const unitY: number = Math.max(1, way[1]![1] - hipsY);
    const hipPlace: number = stations[2]!.place;
    const rawTip: number = (crotchY - hipsY) / unitY;
    // Guard against mismatched joints/body (e.g. unit fixtures); stay below the lower hip station.
    const targetTip: number = Math.min(hipPlace - 0.12, Math.max(reach.from - 0.1, rawTip));
    const taperFrom: number = Math.min(hipPlace, targetTip + 0.28);
    const targetFrom: number = Math.min(taperFrom - 0.04, targetTip + 0.025);
    if (taperFrom > targetTip + 0.06 && targetFrom > reach.from + 1e-4) {
      reach = {
        ...reach,
        from: targetFrom,
        root: Math.max(reach.root, targetFrom),
        ...(reach.seat !== undefined && { seat: Math.max(reach.seat, targetFrom) }),
        round: [...(reach.round ?? []), { from: taperFrom, to: targetTip, power: 2.2 }],
      };
      changed = true;
    }
  }

  // 2. Align the `highHipCircumference` station with the person's midpoint between `waistHeight` and `seat`.
  if (body.waistHeight !== undefined) {
    const highHipIdx: number = stations.findIndex(({ own }) => own === "highHipCircumference");
    const waistIdx: number = stations.findIndex(({ section }) => section === "waist");
    if (highHipIdx > 0 && waistIdx > highHipIdx) {
      const seatPlace: number = form.swellings.buttock?.place ?? 0.196;
      const seatY: number = way[0]![1] + seatPlace * Math.max(1, way[1]![1] - way[0]![1]);
      const targetPlace: number = wayPlaceAtY(way, 0.5 * (body.waistHeight + seatY));
      const lo: number = stations[highHipIdx - 1]!.place + 0.15;
      const hi: number = stations[waistIdx]!.place - 0.15;
      const clamped: number = Math.min(hi, Math.max(lo, targetPlace));
      if (Math.abs(clamped - stations[highHipIdx]!.place) > 1e-3) {
        stations[highHipIdx] = { ...stations[highHipIdx]!, place: clamped };
        changed = true;
      }
    }
  }

  let adapted: IHumanLimbForm = changed ? { ...form, stations, reach } : form;

  // 3. Calibrate the neck-base transition stations [2.7..3.25] via 1D secant fit so the
  // trunk's ISO 8559-1 5.3.3 saddle perimeter matches `body.neckBaseCircumference`.
  if (body.sideNeckPointHeight !== undefined && body.suprasternaleHeight !== undefined) {
    const neckBaseIndices: number[] = [];
    for (let i: number = 0; i < adapted.stations.length; ++i) {
      const st: IHumanLimbForm.IStation = adapted.stations[i]!;
      if (st.place >= 2.7 && st.place <= 3.25 && st.girth.neckBaseCircumference !== undefined) {
        neckBaseIndices.push(i);
      }
    }
    if (neckBaseIndices.length > 0) {
      const buildScaled = (scale: number): IHumanLimbForm => ({
        ...adapted,
        stations: adapted.stations.map((st, idx) => {
          if (!neckBaseIndices.includes(idx)) return st;
          const nb: number = st.girth.neckBaseCircumference!;
          const ub: number | undefined = st.girth.underbustCircumference;
          const nk: number | undefined = st.girth.neckCircumference;
          return {
            ...st,
            girth: {
              ...st.girth,
              neckBaseCircumference: nb * scale,
              ...(ub !== undefined && { underbustCircumference: ub * (0.4 + 0.6 * scale) }),
              ...(nk !== undefined && { neckCircumference: nk * (0.65 + 0.35 * scale) }),
            },
          };
        }),
      });
      const rawFrame = frameHumanLimb(way, AHEAD);
      const evalErr = (scale: number): number => {
        const cand: IHumanLimbForm = buildScaled(scale);
        const measures = measureHumanLimb(cand, body);
        const radii0: number[] = measures.girths.map((g) => g / (2 * Math.PI));
        const skin0 = shapeHumanLimb(cand, radii0, measures.swellings);
        // One perimeter-calibration pass matches `fitHumanLimb` within <0.5 mm without running 60 rounds.
        const radii: number[] = cand.stations.map(({ place }, i) => {
          const drawn: number = tapeHumanSkin((d) => skin0.radius(place, d));
          return drawn > 1e-3 ? radii0[i]! * (measures.girths[i]! / drawn) : radii0[i]!;
        });
        const skin = shapeHumanLimb(cand, radii, measures.swellings);
        const at = (place: number, direction: number): AutoMovieVector3Tuple => {
          const { origin, side, front: before } = rawFrame(place);
          const [mx, my] = skin.middle(place);
          const radius: number = skin.radius(place, direction);
          const turn: number = direction * Math.PI / 180;
          return V.combine([
            [1, origin],
            [mx + radius * AutoMovieGeometryMath.cos(turn), side],
            [my + radius * AutoMovieGeometryMath.sin(turn), before],
          ]);
        };
        return measureTrunkNeckBaseSaddle(
          at,
          way,
          body.cervicaleHeight,
          body.sideNeckPointHeight!,
          body.suprasternaleHeight!,
        ) - body.neckBaseCircumference;
      };
      let s0: number = 1;
      let e0: number = evalErr(s0);
      if (Math.abs(e0) > 1.0) {
        let bestS: number = s0;
        let bestE: number = Math.abs(e0);
        let s1: number = Math.min(1.2, Math.max(0.55, s0 * (body.neckBaseCircumference / Math.max(1, body.neckBaseCircumference + e0))));
        for (let iter: number = 0; iter < 5; ++iter) {
          const e1: number = evalErr(s1);
          if (Math.abs(e1) < bestE) {
            bestE = Math.abs(e1);
            bestS = s1;
          }
          if (Math.abs(e1) <= 0.5) break;
          const slope: number = (e1 - e0) / (s1 - s0);
          if (!Number.isFinite(slope) || Math.abs(slope) < 1e-3) break;
          const sNext: number = Math.min(1.25, Math.max(0.52, s1 - e1 / slope));
          if (Math.abs(sNext - s1) < 1e-4) break;
          s0 = s1;
          e0 = e1;
          s1 = sNext;
        }
        adapted = buildScaled(bestS);
      }
    }
  }
  return adapted;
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
