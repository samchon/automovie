import { type AutoMovieGeometryLoftAssembly, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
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
import { formHumanHip } from "./formHumanHip";
import { layHumanLimbOnTrunk } from "./layHumanLimbOnTrunk";
import { layHumanTrunkWay } from "./layHumanTrunkWay";
import { leanHumanLimb } from "./leanHumanLimb";
import { missHumanHip } from "./missHumanHip";
import { placeHumanNeckMiddle } from "./placeHumanNeckMiddle";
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

/**
 * Places of the trunk and of the arm between which the tape over the shoulders runs, with room at both ends,
 * and the millimetres by which two such tapes differ at most and are the same to a tailor.
 */
const SHOULDERS: { readonly trunk: readonly [number, number]; readonly arm: number; readonly same: number } = { trunk: [2.2, 3.4], arm: 1.5, same: 1 };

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
    & Partial<Pick<IAutoMovieHumanBodyMeasures, "calfHeight" | "inseam">>,
  head: ISketch, notes: IAutoMovieConstructionDiagnostic[] = [], fingers: IAutoMovieHumanPair<IAutoMovieHumanFingerGirths> = { left: {}, right: {} },
  forms?: Omit<IHumanSkinForms, "head" | "ear">,
): Readonly<Record<string, IHumanSkinSketch>> {
  const trunkForm = forms?.trunk ?? HUMAN_TRUNK_FORM;
  const armForm = forms?.arm ?? HUMAN_ARM_FORM;
  const baseLegForm = forms?.leg ?? HUMAN_LEG_FORM;
  const at = (names: readonly string[], own: typeof joints = joints): AutoMovieVector3Tuple[] => names.map((name) => readHumanJoint(own, name));
  const [hips, neckRoot, atlas]: AutoMovieVector3Tuple[] = at(["hips", "neck", "atlas"]);
  const way: AutoMovieVector3Tuple[] = [...layHumanTrunkWay(hips!, neckRoot!), placeHumanNeckMiddle(neckRoot!, atlas!)];
  // Joints that match their reflection serve both sides.
  const mirror: typeof joints | null = reflectHumanJoints(joints) ?? (matchHumanSides(fingers.left, fingers.right) ? null : joints);
  /** Each side with the notes on its limbs. */
  const sides: readonly { readonly own: typeof joints; readonly told: IAutoMovieConstructionDiagnostic[] }[] =
    [joints, ...(mirror ? [mirror] : [])].map((own) => ({ own, told: [] }));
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
    const hips: readonly IHip[] = sides.map(({ own }) => {
      const ownLegNotes: IAutoMovieConstructionDiagnostic[] = [];
      legNotes.push(ownLegNotes);
      const legJoints: AutoMovieVector3Tuple[] = at(["leftUpperLeg", "leftLowerLeg", "leftFoot"], own);
      const legForm: IHumanLimbForm = adaptLegForm(baseLegForm, legJoints, girths);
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
  /** One side of the hip with its reflection. */
  const drawHip = ([bare, thigh]: IHip): [level: number, parts: ISketch["rows"][]] => [bare.frame(seat).origin[1], [
    drawTrunk([bare], detail, step, [seat - BESIDE[0], seat + BESIDE[0]]).rows,
    drawLimb(thigh, ROUND, detail, step, [thigh.reach.from, thigh.reach.from + BESIDE[1]]).rows,
  ]];
  const missHip = (measure: string, asked: number, drawn: number): void => noteHumanGirths(notes, "trunk")(measure, seat, asked, drawn);
  // The tape goes once round both sides, so each gives half of it, and half of the breadth and the depth.
  const sizeHip = (hips: readonly IHip[]): HumanHipSizes => hips.map((hip) => readHumanHip(...drawHip(hip)))
    .reduce((sum, own) => [0, 1, 2].map((k) => sum[k]! + own[k]! / hips.length) as [number, number, number], [0, 0, 0]);
  const { sizes: hipSizes, value: acceptedHip } = fitHumanHipLayout(
    [body.hipCircumference, body.hipBreadth, body.buttockDepth],
    (fit) => {
      const built = layHip(fit);
      return { sizes: sizeHip(built.hips), value: built };
    },
    (drawn) => missHip("hipCircumference", body.hipCircumference, drawn),
  );
  const arms: readonly IHumanLimbTube[] = sides.map(({ own, told }) => prepareHumanLimbTube(armForm,
    at(["leftShoulder", "leftUpperArm", "leftLowerArm", "leftHand"], own), AHEAD, body, noteHumanGirths(told, "arm"), undefined, true));
  const laid: readonly IHip[] = acceptedHip.hips;
  notes.push(...acceptedHip.trunkNotes);
  sides.forEach(({ told }, side) => told.push(...acceptedHip.legNotes[side]!));
  missHumanHip(body, hipSizes, missHip);
  const { acrossBackShoulderWidth: across } = body;
  // The bones hold the shoulder points apart, so the skin of the back can only tell of another width.
  if (across !== undefined) {
    const { rows } = drawTrunk(laid.map(([trunk]) => trunk), detail, step, SHOULDERS.trunk);
    const drawn: number = arms.reduce((sum, arm) => sum + tapeHumanShoulders(rows, drawLimb(arm, ROUND, detail, step, [arm.reach.from, SHOULDERS.arm]).rows,
      [body.biacromialBreadth / 2, HUMAN_SHOULDER_DATUM_FORWARD * body.stature], body.cervicaleHeight) / arms.length, 0);
    if (Math.abs(drawn - across) > SHOULDERS.same)
      noteHumanGirths(notes, "trunk")("acrossBackShoulderWidth", trunkForm.swellings.acromion!.place, across, drawn);
  }
  const limbs: readonly Readonly<Record<string, IHumanSkinSketch>>[] = sides.map(({ own, told }, side) => {
    const [, leg]: IHip = laid[side]!;
    const arm: IHumanLimbTube = arms[side]!;
    const { palm, digits } = sketchHumanHand(own, body, told, side ? fingers.right : fingers.left, forms);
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
    const { sole, parts } = sketchHumanFoot(own, body, ankle, told, forms);
    notes.push(...told.map((note) => (side ? { ...note, node: `${note.node}.right` } : note)));
    return {
      arm: { ...drawArm(arm, palm, detail, step, palmStep), half: arm.girdle },
      leg: { ...drawLeg(leg, ankle, sole, detail, step), half: leg.girdle },
      ...digits, ...parts,
    };
  });
  const neck: number = body.neckCircumference / (2 * Math.PI);
  const trunks: readonly IHumanLimbTube[] = laid.map(([trunk]) => trunk);
  return {
    trunk: drawTrunk(trunks, detail, step),
    head: { ...seatHead(head, trunks[0]!, neck), half: neck },
    ...limbs[0], ...(limbs[1] && nameHumanRightParts(limbs[1])),
  };
}

type IHip = readonly [trunk: IHumanLimbTube, leg: IHumanLimbTube];

/**
 * @param trunks The trunk as its left side dives, and in the mirror as its right side does where it differs.
 * @param range Places between which the trunk is drawn. Without it the whole trunk is.
 */
function drawTrunk(trunks: readonly IHumanLimbTube[], detail: number, step: number, range?: readonly [number, number]): ISketch {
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
function drawLeg(leg: IHumanLimbTube, ankle: IHumanLimbTube, sole: IHumanLimbTube, detail: number, step: number): ISketch {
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

/**
 * Adapt a leg form's calf belly to the person's stated `calfHeight` and keep
 * separated thigh sections laterally clear of the sagittal midline below `inseam`
 * so left and right thighs never fuse across the leg union below the crotch.
 */
function adaptLegForm(
  form: IHumanLimbForm,
  [upperLeg, knee, ankle]: readonly AutoMovieVector3Tuple[],
  body: Pick<IAutoMovieHumanBodyMeasures, HumanLimbTape> & Partial<Pick<IAutoMovieHumanBodyMeasures, "calfHeight" | "inseam">>,
): IHumanLimbForm {
  const shank: number = Math.max(1, knee![1] - ankle![1]);
  const femur: number = Math.max(1, upperLeg![1] - knee![1]);
  const calfStation: IHumanLimbForm.IStation | undefined = form.stations.find(
    ({ girth }) => girth.calfCircumference === 1 && Object.keys(girth).length === 1,
  );
  const calfShift: number = body.calfHeight !== undefined && calfStation !== undefined
    ? Math.min(1.65, Math.max(1.15, 1 + (knee![1] - body.calfHeight) / shank - 0.025)) - calfStation.place
    : 0;
  const crotchY: number | null = body.inseam !== undefined ? ankle![1] + body.inseam : null;
  const minClear: number = 0.008 * body.hipCircumference;
  const rThigh: number = body.thighCircumference / (2 * Math.PI);
  let changed: boolean = calfShift !== 0;
  const stations: IHumanLimbForm.IStation[] = form.stations.map((station) => {
    let next: IHumanLimbForm.IStation = station;
    if (calfShift !== 0 && station === calfStation)
      next = { ...next, place: station.place + calfShift };
    if (crotchY !== null && next.girth.thighCircumference !== undefined && next.place > 0 && next.place < 1) {
      const yAt: number = upperLeg![1] - next.place * femur;
      const femurX: number = Math.abs(upperLeg![0] + next.place * (knee![0] - upperLeg![0]));
      const halfBreadth: number = rThigh / Math.sqrt(Math.max(0.5, next.ratio));
      if (yAt <= crotchY + 0.05 * femur) {
        const medialX: number = femurX - next.side * rThigh - halfBreadth;
        if (medialX < minClear) {
          const shift: number = (minClear - medialX) / Math.max(1, rThigh);
          next = { ...next, side: next.side - shift };
          changed = true;
        }
      }
    }
    return next;
  });
  if (!changed) return form;
  if (calfShift === 0) return { ...form, stations };
  const swellings: Record<string, IHumanLimbForm.ISwelling> = {};
  for (const [name, swelling] of Object.entries(form.swellings)) {
    swellings[name] = swelling.place >= 1.15 && swelling.place <= 1.55
      ? { ...swelling, place: swelling.place + calfShift }
      : swelling;
  }
  return { ...form, stations, swellings };
}
