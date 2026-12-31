import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
} from "@automovie/interface";

import type { IHumanHeadLandmarks } from "../../head/IHumanHeadLandmarks";
import type { IHumanSkeletonLaw } from "../../head/IHumanSkeletonLaw";
import { humanHeadJointsOf } from "../../head/head-joints/humanHeadJointsOf";
import type { IHumanHeadMidline } from "../../head/head-landmarks/IHumanHeadMidline";
import { humanBitragionBreadth } from "../../head/head-landmarks/humanBitragionBreadth";
import { humanHeadLandmarksOf } from "../../head/head-landmarks/humanHeadLandmarksOf";
import { humanHeadMidlineOf } from "../../head/head-landmarks/humanHeadMidlineOf";
import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import { HUMAN_HEAD_FORM } from "../limb/HUMAN_HEAD_FORM";
import { HUMAN_HEAD_SITES } from "../limb/HUMAN_HEAD_SITES";
import type { IHumanLimbForm } from "../limb/IHumanLimbForm";
import type { IHumanLimbTube } from "../limb/IHumanLimbTube";
import type { IHumanNeck } from "../limb/IHumanNeck";
import { prepareHumanLimbTube } from "../limb/prepareHumanLimbTube";
import { noteHumanGirths } from "../noteHumanGirths";
import { readHumanJoint } from "../readHumanJoint";
import type { IHumanHead } from "./IHumanHead";
import type { IHumanNose } from "./IHumanNose";
import { borderHumanJaw } from "./borderHumanJaw";
import { closeHumanHead } from "./closeHumanHead";
import { layHumanNose } from "./layHumanNose";
import { layHumanSkull } from "./layHumanSkull";
import { measureHumanHead } from "./measureHumanHead";
import { prepareHumanHeadLookup } from "./prepareHumanHeadLookup";
import { prepareHumanHeadMap } from "./prepareHumanHeadMap";
import { prepareHumanThroatSupports } from "./prepareHumanThroatSupports";

type ISites = Omit<IHumanHead["landmarks"], "pronasale" | "alare">;
type IPair = Parameters<typeof prepareHumanHeadMap>[0][number];
/** Place of the form between the pogonion and the menton, and the drop of a circle's 45-degree point under its foremost one, per radius. */
const CHIN: { readonly place: number; readonly drop: number } = {
  place: HUMAN_HEAD_SITES.chin,
  drop: 1 - Math.SQRT1_2,
};
/**
 * Surface between the glabella and the inner brow. Half the turn
 * on a fitted section need not be half its width.
 */
const FLANK = { place: 2.162, direction: 84 };
/**
 * Directions and places at which the form lies on the person's own skin already and stays there, so that the ways of the face do not
 * reach it: the neck up to the throat, to the angle of the jaw and to the nape, the side from the tragion up, the head behind the ears,
 * the forehead, and a ring halfway between the widest place and the vertex. The opisthocranion closes it behind.
 */
const STAY: readonly (readonly [turn: number, places: readonly number[]])[] = [
  [90, [2.306, 2.45, 2.6]],
  [69, [2.306]],
  [60, [0, 0.35, 0.7]],
  [45, [2.306, 2.6]],
  [30, [0, 0.5, 1, 1.2]],
  // The back of the cheek already stays on the form from the middle
  // of the ramus up to the arch. closeHumanHead joins the measured
  // displacement of the jaw to that stationary strip with zero end
  // slopes. Adding stationary pairs there would constrain the whole
  // radial field, including the free cheek in front of the strip.
  // The fit would then have to recover the measured arch breadth in
  // just the gap between those pairs and the zygion. Keep the fixed
  // samples on the ear meridian and behind it.
  [0, [0, 0.5, 1, 1.2, 1.98, 2.1, 2.2, 2.4, 2.6]],
  ...[-30, -60].map((turn) => [turn, [0, 0.5, 1, 1.3, 1.6, 1.9, 2.2]] as const),
  [-45, [2.6]],
  [-90, [0, 0.3, 0.6, 0.9, 1.2, 1.52]],
];
/**
 * How much longer than the skin a tape over the top of the head is, women then men. It is drawn over the pressed hair and the roots of the
 * ears (NATICK/TR-88/043).
 *
 * ESTIMATE: the mean tapes of 336.4 and 353.3 mm (Gordon et al. 1989) less the 330.0 and 348.9 of the skin that `layHumanSkull` draws with
 * its usual fullness over a head with the mean breadth and height. Nobody measured both on the same people.
 */
const HAIR: readonly [women: number, men: number] = [6.4, 4.4];

/** Precision in bones of a section at a given height: a hundredth of a millimetre on a 100 mm station, a tenth of `HUMAN_SKIN_ACCURACY`. */
const SECTION: number = 1e-4;
/** Half the way over which the slope of the face is read at the reference head height, and the steepest one that counts: the side of the nose. */
const REF_HEIGHT: number = 220;
const SPAN_SHARE: number = 0.5 / REF_HEIGHT;
const SPAN_BOUNDS: readonly [min: number, max: number] = [0.3, 0.8];
/**
 * Lay the head of one person on the neck's joints and the eyes.
 *
 * The form is built in the person's Frankfort frame, from the eyes and the glabella by the
 * height and the length of the head, so the posture of the neck never tilts the face. One
 * smooth map takes its landmarks to the person's own ones, and its skin below the jaw to
 * that of the person's neck.
 *
 * @param joints Joints of the person, in millimetres: left, up and forward.
 * @param neck Skin of the person's neck, which the head follows up to the jaw.
 * @param notes Takes what the head does not reach.
 * @param prepare Fits the sections used by both the vault and the closed face.
 * @param accuracyMm Requested surface accuracy in millimetres. Coarser output keeps the standard anatomical fit.
 */
export function layHumanHead(
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>, measures: IAutoMovieHumanBodyMeasures, head: IAutoMovieHumanHeadIdentity,
  neck: IHumanNeck, notes: IAutoMovieConstructionDiagnostic[], form: IHumanLimbForm = HUMAN_HEAD_FORM,
  prepare: typeof prepareHumanLimbTube = prepareHumanLimbTube,
  accuracyMm: number = 1000 * HUMAN_SKIN_ACCURACY,
): IHumanHead {
  const precision = Math.min(1, accuracyMm / (1000 * HUMAN_SKIN_ACCURACY));
  const section = SECTION * precision;
  const left: AutoMovieVector3Tuple = readHumanJoint(joints, "leftEye");
  const right: AutoMovieVector3Tuple = readHumanJoint(joints, "rightEye");
  const midline: IHumanHeadMidline = humanHeadMidlineOf(measures, head);
  const skeleton: IHumanSkeletonLaw.IHead = humanHeadJointsOf(
    measures,
    head,
    midline,
  );
  // Fit a single reflected support to both centres. Different axial
  // lengths place the centres at different depths even with the corneas
  // level. Translate the face from the corresponding calibrated mean.
  const eye: AutoMovieVector3Tuple = [
    (left[0] - right[0]) / 2,
    (left[1] + right[1]) / 2,
    (left[2] + right[2]) / 2,
  ];
  const { left: a, right: b } = skeleton.eyes;
  const depth: number = (a.centre[0] + b.centre[0]) / 2;
  // The eyes divide the height of each head in their own way, a child's far lower than an adult's.
  const above: number = skeleton.crown[1] - skeleton.eyes.left.centre[1];
  const below: number = head.height - above;
  const points: IHumanHeadLandmarks = humanHeadLandmarksOf(
    measures,
    head,
    skeleton,
    midline,
  );
  const brow: AutoMovieVector3Tuple = [
    0,
    eye[1] + points.glabella[1] - skeleton.eyes.left.centre[1],
    eye[2] + points.glabella[0] - depth,
  ];
  const inside = (
    { left = 0, up, ahead }: { readonly left?: number; readonly up: number; readonly ahead: number },
  ): AutoMovieVector3Tuple =>
    [
      left * head.length,
      eye[1] + up * (up > 0 ? above : below),
      brow[2] + ahead * head.length,
    ];
  const { neck: root, neckMiddle, sella, crown } = HUMAN_HEAD_SITES;
  const bones: AutoMovieVector3Tuple[] = [root, neckMiddle, sella, crown].map(
    inside,
  );
  const { cervicalArrowApexBelowTragion: deepBelow, cervicalArrowApexBehindTragion: deepBehind, bitragionCoronalArc: arc }: IAutoMovieHumanHeadIdentity = head;
  const ear: AutoMovieVector3Tuple = [
    humanBitragionBreadth(measures.sex, head) / 2,
    brow[1] + points.tragion[1] - points.glabella[1],
    brow[2] + points.tragion[0] - points.glabella[0],
  ];
  const { laid, vault, back, widest }: ReturnType<typeof layHumanSkull> = layHumanSkull(
    form,
    bones,
    brow,
    eye[1] + above,
    head,
    neck,
    measures.sex,
    {
      ...(deepBelow !== undefined && { up: ear[1] - deepBelow }),
      ...(deepBehind !== undefined && { ahead: ear[2] - deepBehind }),
    },
    ear,
    [
      head.minimumFrontalWidth / 2,
      brow[1] + points.frontotemporale[1] - points.glabella[1],
      brow[2] + points.frontotemporale[0] - points.glabella[0],
    ],
    arc === undefined
      ? undefined
      : arc - HAIR[measures.sex === "female" ? 0 : 1],
    notes,
    precision,
  );
  const sections: IHumanLimbTube = prepare(
    laid,
    bones,
    [0, 0, 1],
    // The form may name its own tapes. Inherit their readings
    // without enumerating the other regions of the body.
    Object.create(measures, {
      headCircumference: { value: head.circumference },
    }) as IAutoMovieHumanBodyMeasures & { headCircumference: number },
    noteHumanGirths(notes, "head"),
  );
  const skin: IHumanLimbTube["at"] = (place, turn) => vault(
    sections.at(place, turn),
  );
  // The bone ends behind the centre of the vault. Hold the ellipsoid's
  // pole, rather than the point on a fixed section close to that pole.
  const vertex: AutoMovieVector3Tuple = [0, eye[1] + above, back.middle];
  // Only the two measured extremes and the pole are needed
  // before the jaw and neck close the rest of the form.
  const { eurion, opisthocranion } = HUMAN_HEAD_SITES.landmarks;
  const { goals, fit, stomion, pronasale, tragion, gonion, covering, throat: throatPlace } = measureHumanHead(
    {
      vertex,
      eurion: skin(eurion.place, eurion.direction),
      opisthocranion: skin(opisthocranion.place, opisthocranion.direction),
    },
    eye,
    brow,
    skeleton,
    points,
    neck,
    measures,
    head,
    notes,
    true,
    precision,
  );
  const closed: ReturnType<typeof closeHumanHead> = closeHumanHead(skin, back, {
    tragion,
    gonion,
    ...(covering && { covering }),
    menton: goals.menton!,
    cervical: goals.cervical!,
    throatPlace,
  }, precision);
  const tube: IHumanLimbTube = { ...sections, at: closed() };
  // C is the intersection of the anterior neck and submental tangents
  // (https://pmc.ncbi.nlm.nih.gov/articles/PMC5083688/). Keep it fixed
  // in the fit. The skin at its station lies on the intervening arc.
  const own = Object.fromEntries(Object.entries(HUMAN_HEAD_SITES.landmarks).map((
    [name, { place, direction }],
  ) => [
    name, name === "vertex" ? vertex : name === "cervical" ? goals.cervical! : tube.at(place, direction),
  ])) as ISites;
  const along = (place: number, turn: number): number | undefined =>
    turn === 90
      ? place
      : turn === -90 || turn === 270
        ? 2 * tube.reach.to - place
        : undefined;
  const names = Object.keys(goals) as (keyof ISites)[];
  const pairs: IPair[] = names.map((name) => {
    const { place, direction } = HUMAN_HEAD_SITES.landmarks[name as keyof ISites];
    return [own[name], goals[name]!, along(place, direction), name];
  });
  pairs.push([inside(HUMAN_HEAD_SITES.eye), eye, undefined, "eye"]);
  // The throat already follows the neck up to the tangent round.
  // Its extra fixed samples support the surrounding field only. Where
  // that interval collapses, three near-identical zero shifts can make
  // the whole fit singular. Keep the measured point unconditionally.
  const span: number = Math.max(
    SPAN_BOUNDS[0],
    Math.min(SPAN_BOUNDS[1], SPAN_SHARE * head.height),
  );
  const throat = (place: number): AutoMovieVector3Tuple => median(
    tube.at(place, 90),
    90,
  );
  const supports = prepareHumanThroatSupports(throat, own.cervical, span, section);
  for (const { point, station, label, weight } of supports)
    if (station === 0 || station === 0.7) pairs.push([point, point, station, label, weight]);
  for (const [turn, places] of STAY) for (const place of places) {
    const at: AutoMovieVector3Tuple = median(tube.at(place, turn), turn);
    pairs.push([at, at, along(place, turn), `stay(${turn},${place})`]);
  }
  // Preserve the factorisation order on necks with all three holds.
  for (const { point, station, label, weight } of supports)
    if (station > 0 && station < 0.7) pairs.push([point, point, station, label, weight]);
  // The chin turns from the pogonion to the menton in a quarter circle.
  const [, chinUp, chinAhead] = goals.pogonion!;
  const radius: number = chinUp - goals.menton![1];
  pairs.push([
    tube.at(CHIN.place, 90),
    [0, chinUp - (1 - CHIN.drop) * radius, chinAhead - CHIN.drop * radius],
    along(CHIN.place, 90),
    "chin",
  ]);
  const [browAside, browUp, browAhead] = goals.browHead!;
  const flank = tube.at(FLANK.place, FLANK.direction);
  // Carry the same fraction of the fitted width. A lateral shift
  // here shears the skin over the root of the nose and steepens it.
  const part = flank[0] / own.browHead[0];
  const glabella = goals.glabella!;
  pairs.push([
    flank,
    [
      browAside * part,
      // The ridge is level at both ends.
      glabella[1] + (browUp - glabella[1]) * part * part * (3 - 2 * part),
      // To second order an ellipse falls back with the square of
      // the distance from the median.
      glabella[2] + (browAhead - glabella[2]) * part * part,
    ],
    undefined,
    "flank",
  ]);
  // closeHumanHead draws the median floor along the measured tangent
  // after mapping the chin. Its interior has no independent shifts. On a
  // short floor, sampling it again here makes the field nearly singular.
  const map = prepareHumanHeadMap(pairs, names, notes);
  // The control polygon locates the cheek before the map exists. A
  // measured tape follows the convex part of the final section, where
  // the skin can stand well outside the polygon between its vertices.
  // Retain the two possible results of the tape fit. The map owns one
  // solved field per trial, independent of the next right-hand side.
  let firstSites: Partial<ISites> | undefined;
  let firstMap: IHumanHead["carry"] | undefined;
  let lastMap: IHumanHead["carry"] | undefined;
  const fitted = fit?.((sites) => {
    lastMap = map.fit(sites);
    if (!firstSites) {
      firstSites = sites;
      firstMap = lastMap;
    }
    return sectionOf(closed(lastMap), tragion, goals.subnasale!, section);
  });
  const carry: IHumanHead["carry"] = (fitted === firstSites ? firstMap : lastMap) ?? map.fit();
  const at: IHumanHead["at"] = closed(carry);
  const frontLookup = prepareHumanHeadLookup(at, "front", precision);
  const front: IHumanHead["front"] = frontLookup.at;
  // Keep the support of the form at the base of the vault. The eurion
  // itself lies on the finished side at the height used by the skull,
  // which changes with the height of the ear on this person.
  const level = (place: number): number => at(place, 0)[1] - widest;
  const side: number = AutoMovieGeometryMath.bracketedRoot(
    level,
    2,
    tube.reach.to,
    section,
  );
  const landmarks: ISites = Object.fromEntries(
    Object.entries(own).map(([name, place]) => [name, name === "eurion" ? at(side, 0) : carry(place)]),
  ) as ISites;
  // Check the actual fitted support. A thicker neck enclosing the
  // measured angle is a normal contact, a narrower skin is a failed fit.
  const support = goals.gonion![0];
  if (Math.abs(landmarks.gonion[0] - support) > accuracyMm)
    notes.push({
      node: "head", contract: "mandibularWidth",
      detail: `The angle is ${gonion[0]} mm aside. The skin reaches ${landmarks.gonion[0]} mm for a support of ${support} mm (tolerance ${accuracyMm} mm).`,
    });
  // Read the achieved spans after fitting. In particular, a released
  // field or a moved jaw must not turn an observation into a claimed fit.
  const report = (key: "cheekHeight" | "cheekProminence" | "chinWidth" | "browProjection" | "bridgeBreadth" | "cheekFullness", value: number): void => {
    const target: number | undefined = head[key];
    if (target !== undefined && Math.abs(value - target) > accuracyMm)
      notes.push({
        node: "head", contract: key,
        detail: `The fitted profile gives ${value} mm for ${target} mm at head.${key} (tolerance ${accuracyMm} mm). Check the neighbouring landmark measurements.`,
      });
  };
  const { cheekbone, buccal, jawMiddle } = landmarks;
  report("cheekHeight", cheekbone[1] - landmarks.subnasale[1]);
  report("cheekProminence", cheekbone[2] - tragion[2]);
  report("chinWidth", 2 * landmarks.chinSide[0]);
  report("browProjection", landmarks.supraorbitale[2] - landmarks.glabella[2]);
  report("bridgeBreadth", 2 * landmarks.noseSide[0]);
  if (head.cheekFullness !== undefined) {
    const mid: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.add(cheekbone, jawMiddle), 0.5);
    const radial = AutoMovieGeometrySolidVector.unit([mid[0], 0, mid[2] - tragion[2]]);
    if (radial) report("cheekFullness", AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(buccal, mid), radial));
    else notes.push({
      node: "head", contract: "cheekFullness",
      detail: `The fitted cheek lies on the tragion axis. Its outward offset of ${head.cheekFullness} mm has no direction.`,
    });
  }
  const nose: IHumanNose = layHumanNose(
    { ...landmarks, pronasale },
    measures.sex,
    head.face.nose,
    front,
    notes,
    frontLookup.nasalSupport,
    precision,
  );
  return {
    tube,
    precision,
    mapped: !map.refused,
    jaw: borderHumanJaw,
    carry,
    at,
    stomion,
    tragion,
    front,
    nose,
    landmarks: { ...landmarks, pronasale, alare: nose.alare },
    steep: (left, height) => {
      const [aside, up]: readonly [number, number] = frontLookup.slope(
        left,
        height,
      );
      return Math.min(
        STEEPEST,
        // At the mirror plane the side tangents of a smooth reflected graph cancel exactly.
        AutoMovieGeometryMath.hypot(1, left === 0 ? 0 : aside, up),
      );
    },
    steepAt: (place, direction, point) => {
      const byPlace: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(at(place + 1e-4, direction), point), 1e4);
      if (point[0] === 0) {
        const up: number = Math.abs(byPlace[1]) > 1e-9 ? byPlace[2] / byPlace[1] : 0;
        return Math.min(STEEPEST, AutoMovieGeometryMath.hypot(1, up));
      }
      const byTurn: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(at(place, direction + 1e-2), point), 1e2);
      const area: number = byPlace[0] * byTurn[1] - byPlace[1] * byTurn[0];
      if (Math.abs(area) < 1e-9) return 1;
      const aside: number = (byPlace[2] * byTurn[1] - byTurn[2] * byPlace[1]) / area;
      const up: number = (byTurn[2] * byPlace[0] - byPlace[2] * byTurn[0]) / area;
      return Math.min(STEEPEST, AutoMovieGeometryMath.hypot(1, aside, up));
    },
    side: prepareHumanHeadLookup(at, "side", precision).at,
  };
}

const STEEPEST: number = 4;

/** Walk the taut half tape from tragion to subnasale in their shared plane.
 * A turn toward the face bridges a hollow. The two ends are fixed. */
function sectionOf(
  at: IHumanHead["at"],
  ear: AutoMovieVector3Tuple,
  end: AutoMovieVector3Tuple,
  section: number,
): AutoMovieVector3Tuple[] {
  const across = AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(end, ear), [1, 0, 0]);
  const held: AutoMovieVector3Tuple[] = [ear];
  const add = (point: AutoMovieVector3Tuple): void => {
    while (held.length > 1) {
      const last = held.at(-1)!;
      const turn = AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(last, held.at(-2)!), AutoMovieGeometrySolidVector.sub(point, last));
      if (AutoMovieGeometrySolidVector.dot(turn, across) < 0) break;
      held.pop();
    }
    held.push(point);
  };
  // A 2.5 degree chord on a 100 mm radius misses by less than 0.025 mm.
  for (let turn = 0; turn < 90; turn += 2.5) {
    const { jowl, eurion } = HUMAN_HEAD_SITES.landmarks;
    const height = (point: AutoMovieVector3Tuple): number => AutoMovieGeometrySolidVector.dot(across, AutoMovieGeometrySolidVector.sub(point, ear));
    const low = height(at(jowl.place, turn));
    if (low >= 0) continue;
    let place: number = eurion.place;
    let point = at(place, turn);
    const high = height(point);
    if (high <= 0) continue;
    // Illinois starts at the two limits and returns its last probe.
    // Reuse the mapped points, keeping the same bracket and precision.
    const root = AutoMovieGeometryMath.bracketedRoot((trial) => {
      if (trial === jowl.place) return low;
      if (trial === eurion.place) return high;
      place = trial;
      point = at(place, turn);
      return height(point);
    }, jowl.place, eurion.place, section);
    if (place !== root) point = at(root, turn);
    if (point[2] > ear[2]) add(point);
  }
  add(end);
  return held.slice(1);
}

/** A point before or behind the bones lies on the median plane, without what rounding leaves of its side. */
function median(
  point: AutoMovieVector3Tuple,
  turn: number,
): AutoMovieVector3Tuple {
  return Math.abs(turn) === 90 ? [0, point[1], point[2]] : point;
}
