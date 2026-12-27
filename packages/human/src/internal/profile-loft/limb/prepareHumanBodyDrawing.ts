import {
  AutoMovieGeometrySolidVector as V,
  type AutoMovieGeometryLoftAssembly,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanFingerGirths,
} from "@automovie/interface";

import { humanAcromionForward } from "../../arm/shoulder-datum/humanAcromionForward";
import type { IHumanSkinForms } from "../IHumanSkinForms";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { noteHumanGirths } from "../noteHumanGirths";
import { readHumanJoint } from "../readHumanJoint";
import { HUMAN_ANKLE_REACH } from "./HUMAN_ANKLE_REACH";
import { HUMAN_ARM_FORM } from "./HUMAN_ARM_FORM";
import { HUMAN_LEG_FORM } from "./HUMAN_LEG_FORM";
import type { HumanLimbTape } from "./HumanLimbTape";
import type { IHumanFold } from "./IHumanFold";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import type { IHumanTrunk } from "./IHumanTrunk";
import { adaptHumanLegForm } from "./adaptHumanLegForm";
import { broadenHumanElbow } from "./broadenHumanElbow";
import { layHumanLimbOnTrunk } from "./layHumanLimbOnTrunk";
import { layHumanShoulder } from "./layHumanShoulder";
import { layHumanThigh } from "./layHumanThigh";
import { partHumanLegs } from "./partHumanLegs";
import { placeHumanHeight } from "./placeHumanHeight";
import { placeHumanSketches } from "./placeHumanSketches";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";
import { projectHumanWrist } from "./projectHumanWrist";
import { scaleHumanAnkle } from "./scaleHumanAnkle";
import { seatHumanHead } from "./seatHumanHead";
import { shapeHumanFold } from "./shapeHumanFold";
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
const ROUND: readonly number[] = Array.from(
  { length: 42 },
  (_, i) => 360 * i / 42,
);
/** The knuckles and the pads of the palm are narrower than any muscle. Its sketches lie this far apart at most, in millimetres. */
const PALM_STEP: number = 4.5;
/** Own: the last sketch of the arm lies this share of the forearm before the first of the palm, as far as two sketches of the palm lie apart. */
const BEFORE_PALM: number = 0.02;
/** The palm's end closes in a point this share of its bone after the last sketch. */
const CLOSE: number = 0.004;

/** The point that closes an end lies this share of the end's radius beyond it. */
const DOME: number = 0.35;

/** Places of the trunk and arm crossed by the shoulder tape, with room at both ends. */
const SHOULDERS: { readonly trunk: readonly [number, number]; readonly arm: number } = {
  trunk: [2.2, 3.4],
  arm: 1.5,
};
/** Two tapes over the back that agree to a millimetre are the same to a tailor. */
const BACK_TAPE: number = 1;

/**
 * Mean radius of a neck that carries no more flesh than an average woman's, against the stature. It measures the join of the
 * neck with the head, whose crease grows with the person and not with the fat round the neck. ESTIMATE: hers is 49.2 mm on 1629.
 */
const NECK: number = 0.0302;
/** The dive of an end keeps this share of its way to the bone. The trunk's end lies wholly inside the head, where it may close farther. */
const KEPT: { readonly limb: number; readonly trunk: number } = {
  limb: 0.25,
  trunk: 0.1,
};

/** The floor of the trunk reaches this share of a thigh's mean radius into each thigh, as wide as `HUMAN_SKIN_ASSEMBLY` joins the two. */
const FLOOR: number = 0.1836;

/** The front axis of the trunk and of every limb starts straight ahead. */
const AHEAD: AutoMovieVector3Tuple = [0, 0, 1];

/** Draw the parts of a body at one scale. Each join uses the tube that carries the adjoining part. */
export function prepareHumanBodyDrawing(body: Body): IDrawing {
  const { detail, step } = scaleOf(body.stature);
  const at = (names: readonly string[], own: Joints): AutoMovieVector3Tuple[] => names.map(
    (name) => readHumanJoint(own, name),
  );
  const leg: IDrawing["leg"] = (
    { tube: trunk, form: trunkForm },
    own,
    notes,
    drawing,
  ) => {
    const legJoints: AutoMovieVector3Tuple[] = at(
      ["leftUpperLeg", "leftLowerLeg", "leftFoot"],
      own,
    );
    const level: number = trunk.frame(trunkForm.hip!.seat).origin[1];
    const { reach, ...form }: IHumanLimbForm = adaptHumanLegForm(
      drawing?.leg ?? HUMAN_LEG_FORM,
      legJoints,
      body,
    );
    const root: number = placeHumanHeight(legJoints, level) ?? reach.root;
    const [tape, , free]: IHumanLimbForm["stations"] = form.stations;
    const [seat, bone]: AutoMovieVector3Tuple[] = [root, tape!.place].map(
      (place) =>
        V.add(
          legJoints[0]!,
          V.scale(V.sub(legJoints[1]!, legJoints[0]!), place),
        ),
    );
    const plane: ReturnType<typeof partHumanLegs> = partHumanLegs(
      body.thighCircumference,
      bone![1],
      legJoints[0]!,
      legJoints[2]!,
    );
    const fold: IHumanFold = shapeHumanFold(
      trunk,
      seat!,
      plane(bone![1]),
      seat![1] - bone![1],
      body.thighCircumference,
    );
    /** The thigh's own section with the sides that the hip and the fold give it. Inside it goes as far past the plane as they lie flat on it. */
    const lay = (
      place: number, [left, height, ahead]: AutoMovieVector3Tuple, { outside, front, back, flat }: IHumanFold["seat"], median?: IHumanLimbForm.IStation["median"],
    ): IHumanLimbForm.IStation => {
      const ratio: number = tape!.ratio * (front - back) / outside;
      const clear: number = plane(height);
      const past: number = Math.max(
        0,
        2 * body.thighCircumference / (Math.PI * (1 + ratio)) - (outside - clear),
      );
      return {
        ...tape!,
        place,
        ratio,
        beside: left - clear + flat * past,
        outside: outside - left,
        median: { ...median, front: front - ahead },
      };
    };
    // It has the size of the fold, into which it passes there, and that of the hip tells it how the skin runs on.
    const stations: IHumanLimbForm.IStation[] = [
      lay(root, seat!, fold.seat, { behind: fold.seat.back - seat![2] }),
      lay(tape!.place, bone!, fold),
      ...form.stations.slice(1),
    ];
    const thigh: IHumanLimbTube = prepareHumanLimbTube(
      {
        ...form,
        stations,
        reach: { ...reach, root, from: root + reach.from - reach.root },
      },
      legJoints,
      AHEAD,
      body,
      noteHumanGirths(notes, "leg"),
      undefined,
      true,
    );
    return {
      tube: layHumanThigh(
        thigh,
        trunk,
        fold,
        [root, tape!.place, free!.place],
        plane,
      ),
      tapes: stations.map(({ place }) => place),
      clear: fold.clear,
    };
  };
  const shoulders: IDrawing["shoulders"] = (
    { tube: trunk, form: trunkForm },
    arms,
    notes,
  ) => {
    const { acrossBackShoulderWidth: across } = body;
    // The bones hold the shoulder points apart, so the skin of the back can only tell of another width.
    if (across !== undefined) {
      const { rows } = drawTrunk(trunk, detail, step, SHOULDERS.trunk);
      const drawn: number = arms.reduce((sum, arm) => sum + tapeHumanShoulders(rows, arm,
        [body.biacromialBreadth / 2, humanAcromionForward(body)], body.cervicaleHeight) / arms.length, 0);
      if (Math.abs(drawn - across) > BACK_TAPE)
        noteHumanGirths(notes, "trunk")("acrossBackShoulderWidth", trunkForm.stations.find((
          { level },
        ) => level === "suprasternale")!.place, across, drawn);
    }
  };
  const foot: IDrawing["foot"] = (fitted, own, drawing) => {
    const told: Notes = [];
    const { tube: leg, tapes }: IFitted = fitted;
    const ankleY: number = leg.frame(2).origin[1];
    const shank: number = Math.max(1, leg.frame(1).origin[1] - ankleY);
    // Scale the sub-ankle dive and band to the person's actual ankle height so the buried
    // leg end always terminates inside the heel pad above the floor (y > 0).
    const ankle: IHumanLimbTube = {
      ...leg,
      reach: scaleHumanAnkle(ankleY, shank),
      girdle: body.ankleCircumference / (2 * Math.PI),
      tipGirdle: body.ankleCircumference / (2 * Math.PI),
    };
    const { sole, parts } = sketchHumanFoot(own, body, ankle, told, drawing);
    return {
      told,
      parts,
      sole,
      leg: {
        ...drawLeg(leg, tapes, ankle, sole, detail, step),
        half: leg.girdle,
      },
    };
  };
  const thigh: IDrawing["thigh"] = ({ tube, tapes }, low) => {
    // Only upright rows descend at the height of the bone in every direction.
    // End on a real station so the last interval has the complete drawing's grid.
    if (!tube.reach.upright) return null;
    const end: number | undefined = tapes.find((place) =>
      place > tube.reach.root && place < HUMAN_ANKLE_REACH.from && tube.frame(place).origin[1] < low);
    if (end === undefined) return null;
    const rows: AutoMovieVector3Tuple[][] = [];
    const places = placeHumanSketches.across(
      tube,
      ROUND,
      step,
      [tube.reach.from, end],
      tapes,
      (place, row) => {
        rows.push(
          row.map((point, k) => buryHumanEnd(tube, place, ROUND[k]!, point)),
        );
      },
    );
    return {
      detail,
      half: tube.girdle,
      rows,
      places,
      start: dome(rows[0]!, rows[1]!),
    };
  };
  const torso: IDrawing["torso"] = (
    { tube: trunk, form: trunkForm, bust },
    leg,
    right,
  ) => {
    // A straight line between two sketches would cut off the tapes of the waist, the chest and the breasts, and the angles in which
    // the throat meets the breastbone and the nape the back.
    const held: number[] = [
      // A supplied high hip has its own tape even though it has no calipers.
      ...trunkForm.stations.flatMap(({ place, corner, section, level, own }) =>
        (corner || section || level === "sideNeck" || (own && body[own] !== undefined) ? [place] : [])),
      ...(trunkForm.breast ? [trunkForm.breast.place] : []),
      ...(bust ? [bust.side.place] : []),
      ...(trunk.reach.tip === undefined ? [] : [trunk.reach.tip]),
    ].sort((a, b) => a - b);
    // The end of the trunk lies in both thighs. An end narrower than the gap between them would hang there as a blade along their sides.
    const width: number = leg
      ? Math.max(
          detail,
          FLOOR * Math.min(leg.tube.girdle, (right ?? leg).tube.girdle),
        )
      : 0;
    const sketch = drawTrunk(
      trunk,
      detail,
      step,
      undefined,
      held,
      leg ? leg.clear + width : 0,
      right && right.clear + width,
      bust,
    );
    // The median changes course at the notch. A single spline through the
    // breastbone and the straight throat dips behind both just above it.
    const notch = trunkForm.stations.find(({ corner }) => corner === "front");
    const row = notch ? sketch.places!.indexOf(notch.place) : -1;
    if (row <= 0 || row + 1 >= sketch.rows.length) return sketch;
    return {
      ...sketch,
      turns: [{ row, points: [sketch.rows[row]!.length / 2] }],
      ...(notch?.level === "suprasternale" && { suprasternale: notch.place }),
    };
  };
  const back: IDrawing["back"] = (torso, notes) => {
    // The heights, sagittal posture and section sizes also constrain the back tape.
    // Report their actual arc before the head joins, keeping the person's joints.
    if (body.backNeckToWaist !== undefined && body.waistHeight !== undefined) {
      const length: number = backArc(
        torso,
        body.waistHeight,
        body.cervicaleHeight,
      );
      if (Math.abs(length - body.backNeckToWaist) > BACK_TAPE)
        notes.push({
          node: "trunk", contract: "the measures that were asked for",
          detail: `backNeckToWaist on the trunk before the head joins is ${length.toFixed(2)} mm between the stated heights. The requested length is ${body.backNeckToWaist.toFixed(2)} mm.`,
        });
    }
  };
  const head: IDrawing["head"] = (trunk, head) => {
    const neck: number = body.neckCircumference / (2 * Math.PI);
    return {
      ...seatHumanHead(head, trunk, neck, NECK * body.stature),
      half: NECK * body.stature,
    };
  };
  return {
    leg,
    thigh,
    ...prepareHumanBodyDrawing.upper(body),
    shoulders,
    foot,
    torso,
    back,
    head,
  };
}
type Body = Pick<IAutoMovieHumanBodyMeasures,
    HumanLimbTape | "acrossBackShoulderWidth" | "biacromialBreadth" | "cervicaleForward" | "cervicaleHeight" | "elbowBreadth" | "stature">
    & Partial<Pick<IAutoMovieHumanBodyMeasures, "sex" | "calfHeight" | "inseam" | "midpatellaHeight" | "axillaHeight" | "acromialHeight" | "bideltoidBreadth" | "waistHeight" | "backNeckToWaist" | "glutealFurrowHeight" | "wristSkinBreadth" | "wristDepth" | "thumbBreadth" | "heelBreadth" | "highHipCircumference">>;
type Joints = Readonly<Record<string, AutoMovieVector3Tuple>>;
type Drawing = Omit<IHumanSkinForms, "head" | "ear">;

type Notes = IAutoMovieConstructionDiagnostic[];

interface IDrawing {
  arm(joints: Joints, notes: Notes, drawing?: Drawing, ridge?: IHumanLimbForm.IShoulder): IHumanLimbTube;
  leg(
    trunk: IHumanTrunk,
    joints: Joints,
    notes: Notes,
    drawing?: Drawing,
  ): IFitted;
  shoulder(arm: IHumanLimbTube): ISketch["rows"];
  shoulders(
    trunk: IHumanTrunk,
    arms: readonly ISketch["rows"][],
    notes: Notes,
  ): void;
  hand(arm: IHumanLimbTube, joints: Joints, fingers: IAutoMovieHumanFingerGirths, drawing?: Drawing): {
    readonly told: Notes;
    readonly digits: Readonly<Record<string, IHumanSkinSketch>>;
    readonly arm: IHumanSkinSketch;
  };
  foot(leg: IFitted, joints: Joints, drawing?: Drawing): {
    readonly told: Notes;
    readonly parts: Readonly<Record<string, IHumanSkinSketch>>;
    readonly sole: IHumanLimbTube;
    readonly leg: IHumanSkinSketch;
  };
  /** Above the crotch the rows are independent of the clearance between the legs. */
  torso(trunk: IHumanTrunk, leg?: IFitted, right?: IFitted): IHumanSkinSketch;
  /** Open leg rows through the first full station below the lowest hip cut. */
  thigh(leg: IFitted, low: number): IHumanSkinSketch | null;
  back(torso: ISketch, notes: Notes): void;
  head(trunk: IHumanLimbTube, head: ISketch): IHumanSkinSketch;
}

function scaleOf(stature: number) {
  const bodyScale: number = Math.min(
    1.15,
    Math.max(0.65, stature / BODY_SCALE_REF),
  );
  const detail: number = DETAIL * bodyScale;
  const step: number = STEP * Math.min(1, bodyScale);
  const palmStep: number = PALM_STEP * Math.min(1, bodyScale);
  return { detail, step, palmStep };
}

export namespace prepareHumanBodyDrawing {
  /** Each arm meets the shared shoulder line in the frame of its own bones. */
  export function upper(body: Pick<Body, "stature" | "elbowBreadth" | "elbowCircumference" | "handCircumference" | "wristCircumference">
    & Partial<IAutoMovieHumanBodyMeasures>): Pick<IDrawing, "arm" | "hand" | "shoulder"> {
    const { detail, step, palmStep } = scaleOf(body.stature);
    const arm: IDrawing["arm"] = (own, notes, drawing, ridge) => {
      const armJoints: AutoMovieVector3Tuple[] = ["leftShoulder", "leftUpperArm", "leftLowerArm", "leftHand"].map(
        (name) => readHumanJoint(own, name),
      );
      return prepareHumanLimbTube(
        layHumanShoulder(drawing?.arm ?? HUMAN_ARM_FORM, armJoints, body, ridge),
        armJoints,
        AHEAD,
        {
          ...body,
          elbowSkinBreadth: broadenHumanElbow(
            body.elbowCircumference,
            body.elbowBreadth,
          ),
        },
        noteHumanGirths(notes, "arm"),
        undefined,
        true,
      );
    };
    const hand: IDrawing["hand"] = (arm, own, fingers, drawing) => {
      const told: IAutoMovieConstructionDiagnostic[] = [];
      const { palm, digits } = sketchHumanHand(
        own,
        body,
        told,
        fingers,
        drawing,
        arm,
      );
      return {
        told,
        digits,
        arm: {
          ...drawArm(arm, palm, detail, step, palmStep, told),
          half: arm.girdle,
        },
      };
    };
    return {
      arm,
      hand,
      shoulder: (tube) => drawLimb(tube, ROUND, detail, step, [tube.reach.from, SHOULDERS.arm]).rows,
    };
  }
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
    const to: AutoMovieVector3Tuple = i === trunk.rows.length
      ? trunk.end!
      : trunk.rows[i]![0]!;
    const low: number = Math.min(from[1], to[1]);
    const high: number = Math.max(from[1], to[1]);
    if (high > bottom && low < top) {
      const share: number = high === low
        ? 1
        : (Math.min(high, top) - Math.max(low, bottom)) / (high - low);
      length += share * V.norm(V.sub(to, from));
    }
    from = to;
  }
  return length;
}

/** Keep the tips of a fitted tape and a chord on either side of each.
 * Split the local five-degree interval without doubling every outline.
 */
function trunkTurns(bust: IHumanTrunk["bust"]): number[] {
  const step = 180 / (HALF - 1);
  const turns = Array.from({ length: HALF }, (_, i) => -90 + step * i);
  if (!bust) return turns;
  for (const turn of [bust.side.turn, bust.turn]) {
    const i = turns.findIndex((one) => one >= turn);
    if (i <= 0 || turn === 90) continue;
    const nearest = turn - turns[i - 1]! < turns[i]! - turn ? i - 1 : i;
    let at = i;
    if (Math.abs(turns[nearest]! - turn) < step / 4) {
      if (turns[nearest] === 0 || Math.abs(turns[nearest]!) === 90)
        at = nearest;
      else {
        turns[nearest] = turn;
        at = nearest;
      }
    } else turns.splice(i, 0, turn);
    const peak = turns[at]!;
    const upper = turns[at + 1];
    const lower = turns[at - 1];
    if (upper !== undefined && upper - peak > step / 2)
      turns.splice(at + 1, 0, (peak + upper) / 2);
    if (lower !== undefined && peak - lower > step / 2)
      turns.splice(at, 0, (peak + lower) / 2);
  }
  return turns;
}

/**
 * @param range Places between which the trunk is drawn. Without it the whole trunk is.
 * @param held Places from the hip upwards at which the whole trunk has a sketch of its own.
 * @param floor Way from the middle at which the sides of the lower end stop to dive.
 */
function drawTrunk(
  trunk: IHumanLimbTube, detail: number, step: number, range?: readonly [number, number], held: readonly number[] = [], floor: number = 0, other: number = floor,
  bust?: IHumanTrunk["bust"],
): ISketch {
  const turns = trunkTurns(bust);
  const { from, to, root } = trunk.reach;
  const rows: AutoMovieVector3Tuple[][] = [];
  const keep = (place: number, raw: AutoMovieVector3Tuple[]): void => {
    const half = (width: number): AutoMovieVector3Tuple[] => raw.map(
      (point, i) => {
        const [x, y, z] = buryHumanEnd(
          trunk,
          place,
          turns[i]!,
          point,
          KEPT.trunk,
          place < root ? width : 0,
        );
        return [i === 0 || i === turns.length - 1 ? 0 : x, y, z];
      },
    );
    const left = half(floor);
    const right = place < root && other !== floor ? half(other) : left;
    rows.push([
      ...left,
      ...right.slice(1, -1).reverse().map(([x, y, z]): AutoMovieVector3Tuple => [-x, y, z]),
    ]);
  };
  const places = range
    ? placeHumanSketches(trunk, turns, step, range, keep)
    : placeHumanSketches.across(
        trunk,
        turns,
        step,
        [from, to],
        [root, ...held],
        keep,
      );
  // The floor closes at the crotch.
  const crotch: number | undefined = range
    ? undefined
    : trunk.reach.round?.[0]?.to;
  return {
    detail,
    rows,
    places,
    end: dome(rows.at(-1)!, rows.at(-2)!),
    start: crotch === undefined ? dome(rows[0]!, rows[1]!) : trunk.at(crotch, 0),
  };
}

/** Draw the arm, whose sketches go on into those of the palm. */
function drawArm(
  arm: IHumanLimbTube,
  palm: IHumanLimbTube,
  detail: number,
  step: number,
  palmStep: number,
  notes: Notes,
): ISketch {
  const { from, to } = palm.reach;
  const rest: AutoMovieVector3Tuple[][] = [];
  const after = placeHumanSketches(
    palm,
    ROUND,
    palmStep,
    [from, to - CLOSE],
    (_, row) => rest.push(row),
  );
  const { turns, end } = projectHumanWrist(arm, rest[0]!, BEFORE_PALM, notes);
  const { corners, rows, places, start } = drawLimb(arm, turns, detail, step, [
    arm.reach.from,
    end,
  ]);
  return {
    detail, corners, start, rows: [...rows, ...rest], end: meanOf(ROUND.map((
      turn,
    ) => palm.at(to, turn))),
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
  const rows: AutoMovieVector3Tuple[][] = [];
  const places = placeHumanSketches(limb, turns, step, range, (place, row) =>
    rows.push(
      row.map((point, k) => buryHumanEnd(limb, place, turns[k]!, point)),
    ),
  );
  return {
    detail,
    rows,
    places,
    start: dome(rows[0]!, rows[1]!),
    end: dome(rows.at(-1)!, rows.at(-2)!),
  };
}

/** Draw the leg, which begins under the trunk's skin, into that of the foot. */
function drawLeg(
  leg: IHumanLimbTube, tapes: readonly number[], ankle: IHumanLimbTube, sole: IHumanLimbTube, detail: number, step: number,
): ISketch & { rows: AutoMovieVector3Tuple[][] } {
  const rows: AutoMovieVector3Tuple[][] = [];
  const places = placeHumanSketches.across(
    leg,
    ROUND,
    step,
    [leg.reach.from, ankle.reach.to],
    tapes,
    (place, row) => {
      rows.push(
        row.map((point, k) =>
          place < ankle.reach.from
            ? buryHumanEnd(leg, place, ROUND[k]!, point)
            : layHumanLimbOnTrunk(ankle, sole, place, ROUND[k]!),
        ),
      );
    },
  );
  const rawEnd: AutoMovieVector3Tuple = dome(rows.at(-1)!, rows.at(-2)!);
  const heelFloor: number = 0.25 * sole.frame(0).origin[1];
  const end: AutoMovieVector3Tuple = [
    rawEnd[0],
    Math.max(heelFloor, rawEnd[1]),
    rawEnd[2],
  ];
  return { detail, rows, places, start: dome(rows[0]!, rows[1]!), end };
}

/**
 * Point of a tube's own skin. At an end that lies in another body it dives without inverting past its bone.
 *
 * @param aside Way from the middle of the body, to the left, that the dive leaves.
 */
function buryHumanEnd(
  tube: IHumanLimbTube,
  place: number,
  turn: number,
  bare: AutoMovieVector3Tuple,
  kept: number = KEPT.limb,
  aside: number = 0,
): AutoMovieVector3Tuple {
  const { out } = tube.bearing(bare, place);
  const radial: number = V.dot(V.sub(bare, tube.frame(place).origin), out);
  const room: number = aside > 0 && out[0] > 0
    ? Math.max(0, bare[0] - aside) / out[0]
    : Infinity;
  const sink: number = Math.min(
    sinkHumanLimb(tube, place, turn),
    (1 - kept) * Math.max(0, radial),
    room,
  );
  return V.add(bare, V.scale(out, -sink));
}

/** Point that closes the end of a loft beyond its last row. */
function dome(
  row: readonly AutoMovieVector3Tuple[],
  before: readonly AutoMovieVector3Tuple[],
): AutoMovieVector3Tuple {
  const middle: AutoMovieVector3Tuple = meanOf(row);
  const size: number = row.reduce((sum, point) => sum + V.norm(V.sub(point, middle)), 0) /
    row.length;
  return V.add(
    middle,
    V.scale(V.unit(V.sub(middle, meanOf(before))) ?? [0, 0, 0], DOME * size),
  );
}

function meanOf(
  points: readonly AutoMovieVector3Tuple[],
): AutoMovieVector3Tuple {
  return V.scale(
    points.reduce<AutoMovieVector3Tuple>(
      (sum, point) => V.add(sum, point),
      [0, 0, 0],
    ),
    1 / points.length,
  );
}
