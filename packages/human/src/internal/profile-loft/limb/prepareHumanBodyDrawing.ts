import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
  AutoMovieGeometryUnitStepOperations,
  type AutoMovieGeometryLoftAssembly,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanFingerGirths,
} from "@automovie/interface";

import { humanAcromionForward } from "../../arm/shoulder-datum/humanAcromionForward";
import { HUMAN_MEASURE_PLANES } from "../../measure-landmarks/HUMAN_MEASURE_PLANES";
import type { IHumanMeasurePlane } from "../../measure-landmarks/IHumanMeasurePlane";
import type { IHumanSkinForms } from "../IHumanSkinForms";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { noteHumanGirths } from "../noteHumanGirths";
import { readHumanJoint } from "../readHumanJoint";
import { HUMAN_ANKLE_REACH } from "./HUMAN_ANKLE_REACH";
import { HUMAN_ARM_FORM } from "./HUMAN_ARM_FORM";
import { HUMAN_LEG_FORM } from "./HUMAN_LEG_FORM";
import { HUMAN_LIMB_DIRECTIONS } from "./HUMAN_LIMB_DIRECTIONS";
import { HUMAN_PALM_FORM } from "./HUMAN_PALM_FORM";
import type { HumanLimbTape } from "./HumanLimbTape";
import type { IHumanFold } from "./IHumanFold";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import type { IHumanTrunk } from "./IHumanTrunk";
import { adaptHumanLegForm } from "./adaptHumanLegForm";
import { archHumanAxilla } from "./archHumanAxilla";
import { attachHumanProfile } from "./attachHumanProfile";
import { broadenHumanElbow } from "./broadenHumanElbow";
import { drapeHumanBust } from "./drapeHumanBust";
import { fitHumanBandSections } from "./fitHumanBandSections";
import { humanBodySketchScale } from "./humanBodySketchScale";
import { humanSectionPlaces } from "./humanSectionPlaces";
import { humanTrunkTurns } from "./humanTrunkTurns";
import { joinHumanShoulders } from "./joinHumanShoulders";
import { layHumanLimbOnTrunk } from "./layHumanLimbOnTrunk";
import { layHumanShoulder } from "./layHumanShoulder";
import { layHumanThigh } from "./layHumanThigh";
import { lineHumanStations } from "./lineHumanStations";
import { partHumanLegs } from "./partHumanLegs";
import { placeHumanHeight } from "./placeHumanHeight";
import { placeHumanPatella } from "./placeHumanPatella";
import { placeHumanSketches } from "./placeHumanSketches";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";
import { projectHumanWrist } from "./projectHumanWrist";
import { scaleHumanAnkle } from "./scaleHumanAnkle";
import { seatHumanHead } from "./seatHumanHead";
import { shapeHumanFold } from "./shapeHumanFold";
import type { shoulderHumanTrunk } from "./shoulderHumanTrunk";
import { sinkHumanFloor } from "./sinkHumanFloor";
import { sinkHumanLimb } from "./sinkHumanLimb";
import { sketchHumanFoot } from "./sketchHumanFoot";
import { sketchHumanHand } from "./sketchHumanHand";
import { tapeHumanShoulders } from "./tapeHumanShoulders";

type ISketch = AutoMovieGeometryLoftAssembly.ISketch;

/** Own: the last sketch of the arm lies this share of the forearm before the first of the palm, as far as two sketches of the palm lie apart. */
const BEFORE_PALM: number = 0.02;
/** The palm's end closes in a point this share of its bone after the last sketch. */
const CLOSE: number = 0.004;

/** The point that closes an end lies this share of the end's radius beyond it. */
const DOME: number = 0.35;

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

/** The front axis of the trunk and of every limb starts straight ahead. */
const AHEAD: AutoMovieVector3Tuple = [0, 0, 1];

/** Draw the parts of a body at one scale. Each join uses the tube that carries the adjoining part. */
export function prepareHumanBodyDrawing(body: Body, accuracyMm?: number): IDrawing {
  const { detail, step } = humanBodySketchScale(body.stature);
  const at = (names: readonly string[], own: Joints): AutoMovieVector3Tuple[] => names.map(
    (name) => readHumanJoint(own, name),
  );
  const leg: IDrawing["leg"] = (
    { tube: trunk, form: trunkForm },
    own,
    notes,
    drawing,
    measured,
  ) => {
    const legJoints: AutoMovieVector3Tuple[] = at(
      ["leftUpperLeg", "leftLowerLeg", "leftFoot"],
      own,
    );
    const level: number = trunk.frame(trunkForm.hip!.seat).origin[1];
    const miss = noteHumanGirths(notes, "leg");
    const { reach, legStations, ...form } = adaptHumanLegForm(
      drawing?.leg ?? HUMAN_LEG_FORM,
      legJoints,
      body,
      measured,
      miss,
    );
    const root: number = placeHumanHeight(legJoints, level) ?? reach.root;
    const [tape, , free]: IHumanLimbForm["stations"] = form.stations;
    const [seat, bone]: AutoMovieVector3Tuple[] = [root, tape!.place].map(
      (place) =>
        AutoMovieGeometrySolidVector.add(
          legJoints[0]!,
          AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(legJoints[1]!, legJoints[0]!), place),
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
      body.glutealFoldLength,
    );
    if (body.glutealFoldLength !== undefined && body.glutealFoldLength > fold.seat.outside)
      miss("glutealFoldLength", tape!.place, body.glutealFoldLength, fold.seat.outside, "The fold cannot pass the lateral seat.");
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
      miss,
      undefined,
      true,
    );
    const tapes = stations.map(({ place }) => place);
    // The upper pole has the lower thigh tape. The other pole, before
    // the tibial tuberosity, has no tape of its own. Keep its section
    // so a chord cannot bridge the return under the kneecap. Use the
    // patellar height of 0.47 knee breadth from HUMAN_LEG_FORM.
    const knee = stations.find(({ girth, through }) => through && girth.kneeCircumference === 1);
    const tuberosity = form.swellings.tibialTuberosity;
    let sections = tapes;
    let lowerPatella: number | undefined;
    if (knee && tuberosity && form.swellings.patella && body.kneeBreadth !== undefined) {
      const index = tapes.indexOf(knee.place) + 1;
      lowerPatella = placeHumanPatella(
        legJoints, knee.place, thigh.frame(knee.place).origin[1], body.kneeBreadth,
        Math.min(tapes[index]!, tuberosity.place), notes,
      );
      if (lowerPatella !== undefined) {
        sections = tapes.slice();
        sections.splice(index, 0, lowerPatella);
      }
    }
    return {
      tube: layHumanThigh(
        thigh,
        trunk,
        fold,
        [root, tape!.place, free!.place],
        plane,
      ),
      tapes,
      sections,
      legStations,
      lowerPatella,
      clear: fold.clear,
    };
  };
  const shoulders: IDrawing["shoulders"] = (
    { form: trunkForm },
    rows,
    arms,
    notes,
  ) => {
    const { acrossBackShoulderWidth: across } = body;
    // The bones hold the shoulder points apart, so the skin of the back can only tell of another width.
    if (across !== undefined) {
      const drawn: number = arms.reduce((sum, arm, i) => sum + tapeHumanShoulders(rows, arm,
        [body.biacromialBreadth / 2, humanAcromionForward(body)], body.cervicaleHeight, i ? -1 : 1) / arms.length, 0);
      if (Math.abs(drawn - across) > BACK_TAPE)
        noteHumanGirths(notes, "trunk")("acrossBackShoulderWidth", trunkForm.stations.find((
          { level },
        ) => level === "suprasternale")!.place, across, drawn);
    }
  };
  const joinFoot: IDrawing["joinFoot"] = ({ tube: leg, tapes, sections, legStations, lowerPatella }, { sole, parts }) => {
    // The fitted foot records the ankle radius at its join.
    const girdle: number = parts.foot!.half!;
    const ankleY: number = leg.frame(2).origin[1];
    const shank: number = Math.max(1, leg.frame(1).origin[1] - ankleY);
    // Scale the sub-ankle dive and band to the person's actual ankle height so the buried
    // leg end always terminates inside the heel pad above the floor (y > 0).
    const ankle: IHumanLimbTube = {
      ...leg,
      reach: scaleHumanAnkle(ankleY, shank),
      girdle,
      tipGirdle: girdle,
    };
    return attachHumanProfile({
      ...drawLeg(leg, sections ?? tapes, ankle, sole, detail, step, accuracyMm),
      half: leg.girdle,
      legStations,
      ...(lowerPatella !== undefined && { lowerPatella }),
    },
      { at: leg.at, reach: leg.reach, tapes, frame: leg.frame, placeOf: leg.placeOf });
  };
  const foot: IDrawing["foot"] = (fitted, own, drawing, legNotes) => {
    const told: Notes = [];
    const girdle = body.ankleCircumference / (2 * Math.PI);
    const fittedFoot = sketchHumanFoot(own, body, { girdle }, told, drawing, accuracyMm);
    return { told, parts: fittedFoot.parts, sole: fittedFoot.sole, leg: joinFoot(fitted, fittedFoot, legNotes ?? told) };
  };
  const thigh: IDrawing["thigh"] = ({ tube, tapes, sections }, low) => {
    // Only upright rows descend at the height of the bone in every direction.
    // End on a real station so the last interval has the complete drawing's grid.
    if (!tube.reach.upright) return null;
    const end: number | undefined = tapes.find((place) =>
      place > tube.reach.root && place < HUMAN_ANKLE_REACH.from && tube.frame(place).origin[1] < low);
    if (end === undefined) return null;
    const rows: AutoMovieVector3Tuple[][] = [];
    const at: IHumanLimbTube["at"] = (place, turn) => buryHumanEnd(tube, place, turn, tube.at(place, turn));
    const places = placeHumanSketches.across(
      { reach: tube.reach, at },
      HUMAN_LIMB_DIRECTIONS,
      step,
      [tube.reach.from, end],
      humanSectionPlaces(tube.reach, sections ?? tapes),
      (_, row) => rows.push(row),
      true,
    );
    fitHumanBandSections({ from: tube.reach.from, to: tapes[1] ?? tube.reach.root },
      places, rows, (place, i) => at(place, HUMAN_LIMB_DIRECTIONS[i]!), undefined, accuracyMm);
    return {
      detail,
      half: tube.girdle,
      rows,
      places,
      start: dome(rows[0]!, rows[1]!),
    };
  };
  const torso: IDrawing["torso"] = (
    source,
    leg,
    right,
    relief,
    notes,
  ) => {
    const { tube: trunk, form: trunkForm, bust } = joinHumanShoulders.standing(source, body);
    // A straight line between two sketches would cut off the tapes of the waist, the chest and the breasts, and the angles in which
    // the throat meets the breastbone and the nape the back.
    const mound = trunk.mound;
    const bustPlace = bust && (bust.place ?? (body.sex === "female" ? trunkForm.breast?.place
      : trunkForm.stations.find(({ section }) => section === "chest")?.place));
    const bustTape = bust && bustPlace !== undefined
      ? { place: bustPlace, turn: bust.turn, side: bust.side }
      : undefined;
    const held: number[] = [
      // A supplied high hip has its own tape even though it has no calipers.
      ...trunkForm.stations.flatMap((station) => {
        const { place, corner, section, level, also, own, median } = station;
        // Keep the point where the upper ridge leaves the arm. A chord
        // across that point cuts under the skin of the deltoid.
        return corner || section || lineHumanStations.isAcromion(station) ||
          level === "sideNeck" || also === "sideNeck" ||
          (median?.middle !== undefined && median.front !== null) ||
          (own && body[own] !== undefined) ? [place] : [];
      }),
      ...(trunkForm.breast ? [trunkForm.breast.place] : []),
      // Preserve the approach, return and fullest descent of the fold.
      ...(mound && mound.height > 0
        ? [1, 11 / 12, 0.75, 0.6, 0.4].map((down) => mound.place - mound.fold * down)
        : []),
      ...(mound?.fullness !== undefined ? [mound.place + mound.upper / 2] : []),
      ...(bust ? [bust.side.place] : []),
      ...(bustTape && bustTape.place !== trunkForm.breast?.place &&
        !trunkForm.stations.some(({ place }) => place === bustTape.place) ? [bustTape.place] : []),
      ...(trunk.reach.tip === undefined ? [] : [trunk.reach.tip]),
    ].sort((a, b) => a - b);
    const turns = humanTrunkTurns(bust, mound);
    const fold: number[] = [];
    const profile: Drawn = mound ? { ...trunk, at: drapeHumanBust(trunk, turns, fold) } : trunk;
    // A relief's contacts are section constraints, not additional
    // survey measurements. Keep them out of the tape address list.
    const supports: readonly number[] = relief?.(profile) ?? [];
    const sketch = drawTrunk(
      profile,
      detail,
      step,
      [
        ...held, ...fold, ...supports,
        ...(mound && mound.height > 0 ? [mound.place - mound.fold, mound.place, mound.place + mound.upper] : []),
      ].sort((a, b) => a - b),
      [leg, right].flatMap((one) => (one ? [sinkHumanFloor(one.tube, one.clear)] : [])),
      turns,
      notes,
      accuracyMm,
    );
    // The median changes course at the notch. A single spline through the
    // breastbone and the straight throat dips behind both just above it.
    const notch = trunkForm.stations.find(({ corner }) => corner === "front");
    const row = notch ? sketch.places!.indexOf(notch.place) : -1;
    const result: IHumanSkinSketch = row <= 0 || row + 1 >= sketch.rows.length ? sketch : {
      ...sketch,
      turns: [{ row, points: [sketch.rows[row]!.length / 2] }],
      ...(notch?.level === "suprasternale" && { suprasternale: notch.place }),
    };
    return attachHumanProfile(result, {
      at: profile.at, reach: profile.reach, tapes: held, frame: profile.frame, placeOf: profile.placeOf,
      ...(mound && { mound }),
      ...(bustTape && { bustTape }),
    });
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
    ...prepareHumanBodyDrawing.upper(body, accuracyMm),
    shoulders,
    joinFoot,
    foot,
    torso,
    back,
    head,
  };
}
type Body = Pick<IAutoMovieHumanBodyMeasures,
    HumanLimbTape | "acrossBackShoulderWidth" | "biacromialBreadth" | "cervicaleForward" | "cervicaleHeight" | "elbowBreadth" | "stature" | "glutealFoldLength">
    & Partial<Pick<IAutoMovieHumanBodyMeasures, "sex" | "calfHeight" | "inseam" | "midpatellaHeight" | "kneeBreadth" | "axillaHeight" | "acromialHeight" | "bideltoidBreadth" | "waistHeight" | "backNeckToWaist" | "glutealFurrowHeight" | "wristSkinBreadth" | "wristDepth" | "thumbBreadth" | "heelBreadth" | "highHipCircumference">>;
type Joints = Readonly<Record<string, AutoMovieVector3Tuple>>;
type Drawing = Omit<IHumanSkinForms, "head" | "ear">;

type Notes = IAutoMovieConstructionDiagnostic[];
type Drawn = shoulderHumanTrunk.IDrawn["tube"];

interface IDrawing {
  arm(joints: Joints, notes: Notes, drawing?: Drawing, ridge?: IHumanLimbForm.IShoulder): IHumanLimbTube;
  leg(
    trunk: IHumanTrunk,
    joints: Joints,
    notes: Notes,
    drawing?: Drawing,
    measured?: Parameters<typeof adaptHumanLegForm>[3],
  ): IFitted;
  /** Tape the back between the shoulder points on the drawn trunk and arms. */
  shoulders(
    trunk: Pick<IHumanTrunk, "form">,
    torso: ISketch["rows"],
    arms: readonly ISketch["rows"][],
    notes: Notes,
  ): void;
  hand(arm: IHumanLimbTube, joints: Joints, fingers: IAutoMovieHumanFingerGirths, drawing?: Drawing): {
    readonly told: Notes;
    readonly digits: Readonly<Record<string, IHumanSkinSketch>>;
    readonly arm: IHumanSkinSketch;
  };
  /** Seat another leg on an already fitted sole of the same foot. */
  joinFoot(leg: IFitted, foot: Pick<ReturnType<typeof sketchHumanFoot>, "sole" | "parts">, notes?: Notes): IHumanSkinSketch;
  foot(leg: IFitted, joints: Joints, drawing?: Drawing, legNotes?: Notes): {
    readonly told: Notes;
    readonly parts: Readonly<Record<string, IHumanSkinSketch>>;
    readonly sole: IHumanLimbTube;
    readonly leg: IHumanSkinSketch;
  };
  /** Above the crotch the rows are independent of the clearance between the legs. */
  torso(
    trunk: shoulderHumanTrunk.IDrawn,
    leg?: IFitted,
    right?: IFitted,
    relief?: (profile: Drawn) => readonly number[],
    notes?: Notes,
  ): IHumanSkinSketch;
  /** Open leg rows through the first full station below the lowest hip cut. */
  thigh(leg: IFitted, low: number): IHumanSkinSketch | null;
  back(torso: ISketch, notes: Notes): void;
  head(trunk: IHumanLimbTube, head: ISketch): IHumanSkinSketch;
}

export namespace prepareHumanBodyDrawing {
  /** Each arm meets the shared shoulder line in the frame of its own bones. */
  export function upper(body: Pick<Body, "stature" | "elbowBreadth" | "elbowCircumference" | "handCircumference" | "wristCircumference">
    & Partial<IAutoMovieHumanBodyMeasures>, accuracyMm?: number): Pick<IDrawing, "arm" | "hand"> {
    const { detail, step, palmStep } = humanBodySketchScale(body.stature);
    const arm: IDrawing["arm"] = (own, notes, drawing, ridge) => {
      const armJoints: AutoMovieVector3Tuple[] = ["leftShoulder", "leftUpperArm", "leftLowerArm", "leftHand"].map(
        (name) => readHumanJoint(own, name),
      );
      // ESTIMATE for an extended arm. In 99 controls of the lateral epicondylalgia
      // study (table 3), both sexes gained 20 mm of girth 50 mm above the joint.
      // The independent upper arm slant in PMC7126166 gives 17 mm over that span.
      const measures = {
        ...body,
        proximalElbowGirth: body.elbowCircumference + 20,
        elbowSkinBreadth: broadenHumanElbow(body.elbowCircumference, body.elbowBreadth),
      };
      return prepareHumanLimbTube(
        layHumanShoulder(drawing?.arm ?? HUMAN_ARM_FORM, armJoints, measures, ridge, notes),
        armJoints,
        AHEAD,
        measures,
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
        accuracyMm,
      );
      return {
        told,
        digits,
        arm: drawArm(arm, palm, detail, step, palmStep, told, drawing?.palm ?? HUMAN_PALM_FORM,
          body.axillaHeight === undefined ? undefined : HUMAN_MEASURE_PLANES.axillaryArmCircumference(
            { joints: own }, { axillaHeight: body.axillaHeight },
          ), readHumanJoint(own, "leftUpperArm")),
      };
    };
    return { arm, hand };
  }
}

/** A limb with the places of its tapes, on each of which a sketch lies. */
interface IFitted {
  readonly tube: IHumanLimbTube;
  readonly tapes: readonly number[];
  /** Additional anatomical sections stay out of the measured tape list. */
  readonly sections?: readonly number[];
  readonly legStations?: Readonly<Record<number, number>>;
  readonly lowerPatella?: number;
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
      length += share * AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(to, from));
    }
    from = to;
  }
  return length;
}

/**
 * @param held Places from the hip upwards at which the trunk has a sketch of its own.
 * @param floors How the lower end goes into the left thigh, and into the right one if that differs. Without any it dives by itself.
 */
function drawTrunk(
  trunk: Drawn, detail: number, step: number, held: readonly number[], floors: readonly ReturnType<typeof sinkHumanFloor>[], turns: readonly number[],
  notes?: Notes, accuracyMm?: number,
): IHumanSkinSketch {
  const floor = floors.at(0);
  const other = floors.at(1);
  const width = floor === undefined || other === undefined ? 0 : Math.min(floor.width, other.width);
  const { from, to, root, tip } = trunk.reach;
  // Space the closing rows by the skin after it has turned into the head.
  const at = (place: number, turn: number): AutoMovieVector3Tuple => {
    const point = trunk.at(place, turn);
    return tip !== undefined && place > tip ? buryHumanEnd(trunk, place, turn, point, KEPT.trunk) : point;
  };
  const rows: AutoMovieVector3Tuple[][] = [];
  // The hip collar samples both sides at a common axial row. Place that
  // row on the trunk before sinking each half into its own thigh.
  const keep = (place: number, raw: AutoMovieVector3Tuple[]): void => {
    const half = (sink?: typeof floor): AutoMovieVector3Tuple[] => raw.map(
      (point, i) => {
        const [x, y, z] = place >= root ? point : sink ? sink(point) : buryHumanEnd(trunk, place, turns[i]!, point, KEPT.trunk);
        return [i === 0 || i === turns.length - 1 ? 0 : x, y, z];
      },
    );
    const left = half(floor);
    const right = place < root && other ? half(other) : left;
    // Both thighs can carry the front of the trunk. Join their depths
    // across only the floor they share. The two median points belong
    // to both halves, even though the row keeps just the left copies.
    if (left !== right) {
      for (let i = left.length - 1; i >= 0; --i) {
        const a = left[i]!;
        const b = right[i]!;
        if (a[2] === b[2] || (i !== 0 && i !== left.length - 1 && raw[i]![0] >= width)) continue;
        const blend = a[0] === 0 ? 0.5 : AutoMovieGeometryUnitStepOperations.smoothstepBetween(-width, width, a[0]);
        const za = a[2];
        const zb = b[2];
        a[2] = za * blend + zb * (1 - blend);
        b[2] = zb * blend + za * (1 - blend);
      }
    }
    rows.push([
      ...left,
      ...right.slice(1, -1).reverse().map(([x, y, z]): AutoMovieVector3Tuple => [-x, y, z]),
    ]);
  };
  const split = trunk.separateAbove ?? to;
  const tube = { reach: trunk.reach, at, mound: trunk.mound };
  const places = placeHumanSketches.across(tube, turns, step, [from, split], [root, ...held], keep, true);
  if (split < to) {
    // Either shoulder may set the spacing. Both halves share the two median points.
    const around = [...turns, ...turns.slice(1, -1).reverse().map((turn) => 180 - turn)];
    const upper = placeHumanSketches.across(tube, around, step, [split, to], held, (place, row) => {
      if (place === split && split > from) return;
      for (const i of [0, turns.length - 1]) {
        const [, y, z] = row[i]!;
        row[i] = [0, y, z];
      }
      rows.push(row);
    }, true);
    places.push(...upper.slice(1));
  }
  // The floor closes at the crotch.
  const crotch: number | undefined = trunk.reach.round?.[0]?.to;
  const bearing = (i: number) => i < turns.length ? turns[i]! : 180 - turns[2 * (turns.length - 1) - i]!;
  const findings = notes && { node: "trunk", notes };
  if (trunk.mound && trunk.mound.height > 0) {
    const { place, fold } = trunk.mound;
    fitHumanBandSections({ from: place - fold, to: place }, places, rows, (p, i) => {
      const turn = bearing(i);
      if (turn <= 90 || p > split) return at(p, turn);
      const [x, y, z] = at(p, 180 - turn);
      return [-x, y, z];
    }, findings, accuracyMm);
  }
  return {
    detail,
    rows,
    places,
    bearings: turns,
    end: dome(rows.at(-1)!, rows.at(-2)!),
    start: crotch === undefined ? dome(rows[0]!, rows[1]!) : trunk.at(crotch, 0),
  };
}

// ESTIMATE across builds and ages. Space the knuckle columns as on an
// ellipse three quarters as deep as wide. The actual palm is flatter,
// but a full redistribution leaves large gaps over the back of the hand.
const PALM_COLUMNS = HUMAN_LIMB_DIRECTIONS.map((_, i) => i);
const PALM_OFFSETS = HUMAN_LIMB_DIRECTIONS.map((turn) => {
  const angle = turn * Math.PI / 180;
  const aim = AutoMovieGeometryMath.atan2(0.75 * AutoMovieGeometryMath.sin(angle), AutoMovieGeometryMath.cos(angle)) * 180 / Math.PI;
  return (aim - turn + 540) % 360 - 180;
});

/** Draw the arm, whose sketches go on into those of the palm. */
function drawArm(
  arm: IHumanLimbTube,
  palm: IHumanLimbTube,
  detail: number,
  step: number,
  palmStep: number,
  notes: Notes,
  palmForm: IHumanLimbForm,
  pit?: IHumanMeasurePlane,
  head?: AutoMovieVector3Tuple,
): IHumanSkinSketch {
  const { from, to } = palm.reach;
  const rest: AutoMovieVector3Tuple[][] = [];
  const wristEnd = palm.reach.band?.to ?? from;
  let wrist: number | undefined;
  let hand: number | undefined;
  for (const { girth, place } of palmForm.stations) {
    if (place < from || place > to - CLOSE || Object.keys(girth).length !== 1) continue;
    if (girth.wristCircumference === 1) wrist ??= place;
    else if (girth.handCircumference === 1) hand ??= place;
    else continue;
  }
  // A supplied palm may carry its own oblique tape. Follow its
  // actual station, leaving an unturned custom section untouched.
  const knuckle = palm.reach.lean?.to;
  const fitted = knuckle !== undefined && knuckle > wristEnd && knuckle === hand;
  let previous: number | undefined;
  let share = 0;
  // The wrist sets the arm bearings. Turn only beyond the wrist band
  // and finish on the survey plane, before the web narrows the palm.
  const at = (place: number, column: number): AutoMovieVector3Tuple => {
    if (!fitted) return palm.at(place, column * 360 / HUMAN_LIMB_DIRECTIONS.length);
    if (place !== previous) {
      previous = place;
      share = AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 1, (place - wristEnd) / (knuckle! - wristEnd));
    }
    // Interpolate bearings across the wrap, then evaluate the fitted
    // skin. A chord between the two drawn points shortens a held tape.
    const i: number = Math.floor(column);
    const offset: number = PALM_OFFSETS[i]!;
    const next: number = PALM_OFFSETS[(i + 1) % HUMAN_LIMB_DIRECTIONS.length]!;
    return palm.at(place, column * 360 / HUMAN_LIMB_DIRECTIONS.length + share * (offset + (column - i) * (next - offset)));
  };
  const after = placeHumanSketches.across(
    fitted ? { reach: palm.reach, at } : palm,
    fitted ? PALM_COLUMNS : HUMAN_LIMB_DIRECTIONS,
    palmStep,
    [from, to - CLOSE],
    fitted && knuckle !== undefined ? [knuckle] : [],
    (_, row) => rest.push(row),
    true,
  );
  const { turns, end } = projectHumanWrist(arm, rest[0]!, BEFORE_PALM, notes);
  // The acromial section and crest move with the shoulder and
  // humeral plane. They flank the fitted parabola above the first
  // oblique tape. Preserve their own stations through the armhole.
  const stations = arm.rest?.stations;
  const stylion: number | undefined = stations?.find(({ girth }) => girth.wristCircumference === 1)?.place;
  const elbow: number | undefined = stations?.find(({ girth }) => girth.elbowCircumference === 1)?.place;
  const held: number[] = [...(arm.tapes ?? [])];
  for (const place of [elbow, stylion])
    if (place !== undefined && !held.includes(place)) held.push(place);
  const tapes: readonly number[] = held.sort((a, b) => a - b);
  const axilla = stations?.findIndex(({ across, place }) => across !== undefined && place > 1 && place < 1.5) ?? -1;
  const acromion = stations?.[axilla - 2];
  const crest = stations?.[axilla - 1];
  const deltoid = acromion?.outside !== undefined && crest?.outside !== undefined
    ? [acromion.place, crest.place] as const : undefined;
  const { corners, rows, places, start } = drawLimb(arm, turns, detail, step, [
    arm.reach.from,
    end,
  ], pit, head, deltoid);
  // The two bones have separate coordinates. Use the same conversion
  // for each measured plane and for the loft rows spanning the wrist.
  const onArm = (place: number): number => arm.reach.to + BEFORE_PALM + place - from;
  const palmAt = (station: number, column: number): AutoMovieVector3Tuple => {
    const place: number = wrist !== undefined && station === onArm(wrist) ? wrist
      : hand !== undefined && station === onArm(hand) ? hand
      : Math.min(to, Math.max(from, station - onArm(0)));
    return at(place, column - HUMAN_LIMB_DIRECTIONS.length * Math.floor(column / HUMAN_LIMB_DIRECTIONS.length));
  };
  return attachHumanProfile({
    half: arm.girdle,
    ...(deltoid && { deltoid }),
    ...(wrist !== undefined && hand !== undefined && wrist < hand &&
      { palmStations: { wrist: onArm(wrist), knuckle: onArm(hand) } }),
    wristBearings: turns,
    wristEnd: end,
    detail, corners, start, rows: [...rows, ...rest], end: meanOf(HUMAN_LIMB_DIRECTIONS.map((
      turn,
    ) => palm.at(to, turn))),
    // Those of the palm go on behind the farthest place that the arm can have, so they rise on everybody.
    places: [...places, ...after.map(onArm)],
  }, { at: arm.at, reach: arm.reach, tapes, frame: arm.frame, placeOf: arm.placeOf, palmAt });
}

/**
 * @param turns Directions of the points of each sketch, in degrees.
 * @param range Places between which the limb is drawn. A sketch lies on each of its tapes there.
 */
function drawLimb(
  limb: IHumanLimbTube, turns: readonly number[], detail: number, step: number, range: readonly [number, number], pit?: IHumanMeasurePlane,
  head?: AutoMovieVector3Tuple,
  extraPlaces?: readonly number[],
): ISketch & { rows: AutoMovieVector3Tuple[][]; places: number[] } {
  const rows: AutoMovieVector3Tuple[][] = [];
  // Bracket oblique forearm tapes (`place > 2`) within 0.02 bone units so the bone-normal plane cut
  // below a bent elbow does not truncate the forearm belly across a full longitudinal step.
  const tapes: readonly number[] = [
    ...(limb.tapes ?? []).flatMap((place) =>
      place > 2 && place < 2.8 ? [place - 0.02, place, place + 0.02] : [place],
    ),
    ...(extraPlaces ?? []),
  ].sort((a, b) => a - b);
  const places = placeHumanSketches.across(limb, turns, step, range, tapes, (place, row) =>
    rows.push(
      row.map((point, k) => buryHumanEnd(limb, place, turns[k]!, point)),
    ),
    true,
  );
  // The armpit is the tape between the shoulder and the middle of the humerus.
  // Its row leans across the tape. Move each column along the actual skin
  // towards the crossing, keeping at least half the interval to either row.
  const held = pit && limb.tapes?.find((place) => place > 1 && place < 1.5);
  const index = held === undefined ? -1 : places.indexOf(held);
  if (pit && index > 0 && index + 1 < places.length) {
    const distance = (point: AutoMovieVector3Tuple): number => AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(point, pit.point), pit.normal);
    const together: boolean = rows[index - 1]!.every((point) => distance(point) < 0) &&
      rows[index + 1]!.every((point) => distance(point) > 0);
    for (const [i, turn] of turns.entries()) {
      let from: number = index;
      let here: number = distance(rows[from]![i]!);
      if (here === 0) continue;
      const stride: number = here > 0 ? -1 : 1;
      for (let to = from + stride; to > 0 && to < places.length - 1; to += stride) {
        if (!together && (places[to]! <= 1 || places[to]! >= 1.5 || limb.tapes!.includes(places[to]!))) break;
        const there: number = distance(rows[to]![i]!);
        if (there === 0) break;
        if ((here > 0) !== (there > 0)) {
          const cut: number = here / (here - there);
          // If the tape crosses several rows, use the closer end of
          // each chord. Ease its travel to zero where the ends swap.
          // For f in [0, 1/2], f(1 - 2f) moves at most 1/8 of a span.
          const near: number = together || cut <= 0.5 ? from : to;
          const far: number = near === from ? to : from;
          const f: number = near === from ? cut : 1 - cut;
          const move: number = together ? Math.min(0.5, f) : f * (1 - 2 * f);
          if (move > 0) {
            const place: number = places[near]! + move * (places[far]! - places[near]!);
            rows[near]![i] = buryHumanEnd(limb, place, turn, limb.at(place, turn));
          }
          break;
        }
        from = to;
        here = there;
      }
    }
    if (head) archHumanAxilla(limb, rows, places, turns, head, pit, step);
  }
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
  accuracyMm?: number,
): ISketch & { rows: AutoMovieVector3Tuple[][] } {
  const rows: AutoMovieVector3Tuple[][] = [];
  const places = placeHumanSketches.across(
    leg,
    HUMAN_LIMB_DIRECTIONS,
    step,
    [leg.reach.from, ankle.reach.to],
    tapes,
    (place, row) => {
      rows.push(
        row.map((point, k) =>
          place < ankle.reach.from
            ? buryHumanEnd(leg, place, HUMAN_LIMB_DIRECTIONS[k]!, point)
            : layHumanLimbOnTrunk(ankle, sole, place, HUMAN_LIMB_DIRECTIONS[k]!, accuracyMm),
        ),
      );
    },
    true,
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
 */
function buryHumanEnd(
  tube: Drawn,
  place: number,
  turn: number,
  bare: AutoMovieVector3Tuple,
  kept: number = KEPT.limb,
): AutoMovieVector3Tuple {
  const rawSink: number = sinkHumanLimb(tube, place, turn);
  if (rawSink <= 0) return bare;
  const { out } = tube.bearing(bare, place);
  const origin = tube.frame(place).origin;
  const radial: number = (bare[0] - origin[0]) * out[0] + (bare[1] - origin[1]) * out[1] + (bare[2] - origin[2]) * out[2];
  const sink: number = Math.min(rawSink, (1 - kept) * Math.max(0, radial));
  return sink === 0 ? bare : [bare[0] - out[0] * sink, bare[1] - out[1] * sink, bare[2] - out[2] * sink];
}

/** Point that closes the end of a loft beyond its last row. */
function dome(
  row: readonly AutoMovieVector3Tuple[],
  before: readonly AutoMovieVector3Tuple[],
): AutoMovieVector3Tuple {
  const middle: AutoMovieVector3Tuple = meanOf(row);
  const size: number = row.reduce((sum, point) => sum + AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(point, middle)), 0) /
    row.length;
  return AutoMovieGeometrySolidVector.add(
    middle,
    AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(middle, meanOf(before))) ?? [0, 0, 0], DOME * size),
  );
}

function meanOf(
  points: readonly AutoMovieVector3Tuple[],
): AutoMovieVector3Tuple {
  return AutoMovieGeometrySolidVector.scale(
    points.reduce<AutoMovieVector3Tuple>(
      (sum, point) => AutoMovieGeometrySolidVector.add(sum, point),
      [0, 0, 0],
    ),
    1 / points.length,
  );
}
