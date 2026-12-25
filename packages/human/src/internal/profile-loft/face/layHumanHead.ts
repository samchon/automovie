import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector as V,
  AutoMovieGeometryUnitStepOperations as U,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
} from "@automovie/interface";

import { prepareHumanThinPlateSpline } from "../../thin-plate-spline/prepareHumanThinPlateSpline";
import { HUMAN_HEAD_FORM } from "../limb/HUMAN_HEAD_FORM";
import { HUMAN_HEAD_SITES } from "../limb/HUMAN_HEAD_SITES";
import type { IHumanLimbForm } from "../limb/IHumanLimbForm";
import type { IHumanLimbTube } from "../limb/IHumanLimbTube";
import { placeHumanNeckMiddle } from "../limb/placeHumanNeckMiddle";
import { prepareHumanLimbTube } from "../limb/prepareHumanLimbTube";
import { noteHumanGirths } from "../noteHumanGirths";
import { readHumanJoint } from "../readHumanJoint";
import type { IHumanHead } from "./IHumanHead";
import { measureHumanHead } from "./measureHumanHead";

type ISites = IHumanHead["landmarks"];
type IPair = readonly [from: AutoMovieVector3Tuple, to: AutoMovieVector3Tuple];

/** Millimetres to the third power would leave the spline's system badly scaled. */
const METRES: number = 0.001;
/**
 * Places bounding the cervical-to-cranial transition: below `HOLD` the neck
 * stays concentric with the trunk's `[neck, neckMiddle]` axis across the
 * `seatHead` mating band; over `[HOLD, JOIN]` it transitions C²-smoothly into
 * the carried Frankfort cranial frame.
 */
const HOLD: number = 0.65;
const JOIN: number = 1.25;
/** Maximum derivative of the quintic C² step 6t⁵ − 15t⁴ + 10t³ is 15/8 at t = 1/2. */
const QUINTIC_SLOPE: number = 1.875;
/** Minimum share of cranial sweep progress preserved across the transition so consecutive sections never invert (Bishop tube curvature bound). */
const SWEEP_KEEP: number = 0.35;

/** Nets from which the skin before a point of the face and beside a point of the ear is looked for. */
const NET: INet = { from: 1.1, to: 2.7, step: 0.04, turns: [0, 90], turn: 4 };
const BESIDE: INet = { from: 1, to: 2.4, step: 0.05, turns: [-60, 44], turn: 4 };
interface INet {
  readonly from: number;
  readonly to: number;
  readonly step: number;
  readonly turns: readonly [number, number];
  readonly turn: number;
}
const ROUNDS: number = 12;
/** Half the way over which the slope of the face is read at the reference head height, and the steepest one that counts: the side of the nose. */
const REF_HEIGHT: number = 220;
const SPAN_SHARE: number = 0.5 / REF_HEIGHT;
const SPAN_BOUNDS: readonly [min: number, max: number] = [0.3, 0.8];
const STEEPEST: number = 4;

/**
 * Lay the head of one person on the neck's joints and the eyes.
 *
 * The cranial form is built in the person's Frankfort frame (anchored by the
 * eyes, head height and head length) so cervical posture or thickness can never
 * pitch the chin above the mandibular angle. A pure cranial thin-plate spline
 * takes its landmarks to the person's own facial and vault measures, and a
 * monotone C² cervical-to-cranial transition carries the lower neck smoothly
 * from the person's actual cervical root into the carried cranium while
 * obeying the tubular sweep injectivity bound `C' · along > R |pitch'|`.
 *
 * @param joints Joints of the person, in millimetres: left, up and forward.
 * @param notes Takes what the head does not reach.
 */
export function layHumanHead(
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>, measures: IAutoMovieHumanBodyMeasures, head: IAutoMovieHumanHeadIdentity,
  notes: IAutoMovieConstructionDiagnostic[], form: IHumanLimbForm = HUMAN_HEAD_FORM,
): IHumanHead {
  const neck: AutoMovieVector3Tuple = readHumanJoint(joints, "neck");
  const neckMiddle: AutoMovieVector3Tuple = placeHumanNeckMiddle(neck, readHumanJoint(joints, "atlas"));
  const eye: AutoMovieVector3Tuple = readHumanJoint(joints, "leftEye");
  const inside = ({ up, ahead }: { readonly up: number; readonly ahead: number }): AutoMovieVector3Tuple =>
    [0, eye[1] + up * head.height, eye[2] + ahead * head.length];
  const cranialTube: IHumanLimbTube = prepareHumanLimbTube(
    form,
    [inside(HUMAN_HEAD_SITES.neck), inside(HUMAN_HEAD_SITES.neckMiddle), inside(HUMAN_HEAD_SITES.sella), inside(HUMAN_HEAD_SITES.crown)],
    [0, 0, 1],
    { ...measures, headCircumference: head.circumference },
    noteHumanGirths(notes, "head"),
  );
  const own: ISites = Object.fromEntries(Object.entries(HUMAN_HEAD_SITES.landmarks)
    .map(([name, { place, direction }]) => [name, cranialTube.at(place, direction)])) as ISites;
  const { goals, stomion, tragion } = measureHumanHead(own, eye, measures, head);
  const pairs: IPair[] = Object.entries(goals)
    .map(([name, goal]) => [own[name as keyof ISites], goal]);
  pairs.push([[HUMAN_HEAD_SITES.eye * head.length, eye[1], eye[2]], eye]);
  const cranialCarry: IHumanHead["carry"] = prepareCarry(pairs);

  // Monotone C² cervical-to-cranial transition on [HOLD, JOIN]: track the
  // trunk's actual `[neck, neckMiddle]` axis across the `seatHead` mating band
  // so no radial/centerline collar step forms where `seatHead` releases, then
  // transition smoothly into the carried Frankfort cranium under the tubular
  // sweep injectivity bound.
  const spanTransition: number = JOIN - HOLD;
  const cranOrigin = (place: number): AutoMovieVector3Tuple => cranialCarry(cranialTube.frame(place).origin);
  const cervOrigin = (place: number): AutoMovieVector3Tuple => [
    0,
    neck[1] + place * (neckMiddle[1] - neck[1]),
    neck[2] + place * (neckMiddle[2] - neck[2]),
  ];
  const midPlace: number = 0.5 * (HOLD + JOIN);
  const midA: AutoMovieVector3Tuple = cranOrigin(midPlace - 0.01);
  const midB: AutoMovieVector3Tuple = cranOrigin(midPlace + 0.01);
  const midAlong: AutoMovieVector3Tuple = cranialTube.frame(midPlace).along;
  const baseProgress: number = ((midB[1] - midA[1]) * midAlong[1] + (midB[2] - midA[2]) * midAlong[2]) * 50;
  const coHold: AutoMovieVector3Tuple = cranOrigin(HOLD);
  const cvHold: AutoMovieVector3Tuple = cervOrigin(HOLD);
  const deltaY: number = cvHold[1] - coHold[1];
  const deltaZ: number = cvHold[2] - coHold[2];
  const shiftProj: number = deltaY * midAlong[1] + deltaZ * midAlong[2];
  const maxAllowedProj: number = (1 - SWEEP_KEEP) * baseProgress / (QUINTIC_SLOPE / spanTransition);
  const shiftScale: number = shiftProj > maxAllowedProj && shiftProj > 1e-6 ? maxAllowedProj / shiftProj : 1;

  const neckR: number = measures.neckCircumference / (2 * Math.PI);
  const cervPitch: number = AutoMovieGeometryMath.atan2(neckMiddle[2] - neck[2], Math.max(1e-3, neckMiddle[1] - neck[1]));
  const cranPitch0: number = AutoMovieGeometryMath.atan2(cranialTube.frame(0).along[2], cranialTube.frame(0).along[1]);
  const basePitch: number = Math.max(Math.min(cervPitch, cranPitch0 + 0.25), Math.min(0, cranPitch0));
  const cPitchJoin: number = AutoMovieGeometryMath.atan2(cranialTube.frame(JOIN).along[2], cranialTube.frame(JOIN).along[1]);
  const remProgress: number = baseProgress - (QUINTIC_SLOPE / spanTransition) * Math.max(0, shiftProj * shiftScale);
  const maxDeltaPitch: number = Math.max(0, (1 - SWEEP_KEEP) * remProgress / Math.max(1, neckR * (QUINTIC_SLOPE / spanTransition)));
  const safeBasePitch: number = Math.max(cPitchJoin - maxDeltaPitch, Math.min(cPitchJoin + maxDeltaPitch, basePitch));

  const at: IHumanLimbTube["at"] = (place, turn) => {
    const cran: AutoMovieVector3Tuple = cranialCarry(cranialTube.at(place, turn));
    if (place >= JOIN) return cran;
    const w: number = place <= HOLD ? 0 : U.smootherstep((place - HOLD) / spanTransition);
    const keep: number = (1 - w) * shiftScale;
    const cFrame = cranialTube.frame(place);
    const raw: AutoMovieVector3Tuple = cranialTube.at(place, turn);
    const [dx, dy, dz]: [number, number, number] = [raw[0] - cFrame.origin[0], raw[1] - cFrame.origin[1], raw[2] - cFrame.origin[2]];
    const localSide: number = dx * cFrame.side[0] + dy * cFrame.side[1] + dz * cFrame.side[2];
    const localFront: number = dx * cFrame.front[0] + dy * cFrame.front[1] + dz * cFrame.front[2];
    const cPitch: number = AutoMovieGeometryMath.atan2(cFrame.along[2], cFrame.along[1]);
    const pitch: number = safeBasePitch + w * (cPitch - safeBasePitch);
    const [cosP, sinP]: [number, number] = [AutoMovieGeometryMath.cos(pitch), AutoMovieGeometryMath.sin(pitch)];
    const co: AutoMovieVector3Tuple = cranOrigin(place);
    const cv: AutoMovieVector3Tuple = cervOrigin(place);
    const [oy, oz]: [number, number] = [co[1] + keep * (cv[1] - co[1]), co[2] + keep * (cv[2] - co[2])];
    const cervPt: AutoMovieVector3Tuple = [localSide, oy - localFront * sinP, oz + localFront * cosP];
    const cranOnO: AutoMovieVector3Tuple = [cran[0], oy + (cran[1] - co[1]), oz + (cran[2] - co[2])];
    return [
      cervPt[0] + w * (cranOnO[0] - cervPt[0]),
      cervPt[1] + w * (cranOnO[1] - cervPt[1]),
      cervPt[2] + w * (cranOnO[2] - cervPt[2]),
    ];
  };

  const tube: IHumanLimbTube = { ...cranialTube, at };
  const carry: IHumanHead["carry"] = (point) => point;
  const span: number = Math.max(SPAN_BOUNDS[0], Math.min(SPAN_BOUNDS[1], SPAN_SHARE * head.height));
  const front: IHumanHead["front"] = prepareLook(tube, carry, NET, [0, 1, 2]);
  return {
    tube, carry, stomion, tragion, front,
    steep: (left, height) => Math.min(STEEPEST, AutoMovieGeometryMath.hypot(1,
      (front(left + span, height) - front(Math.max(0, left - span), height)) / (2 * span),
      (front(left, height + span) - front(left, height - span)) / (2 * span))),
    side: prepareLook(tube, carry, BESIDE, [1, 2, 0]),
    landmarks: Object.fromEntries(Object.entries(HUMAN_HEAD_SITES.landmarks)
      .map(([name, { place, direction }]) => [name, at(place, direction)])) as ISites,
  };
}

/** The smooth map that takes the first place of each pair and its reflection to the second one. */
function prepareCarry(pairs: readonly IPair[]): IHumanHead["carry"] {
  const source: AutoMovieVector3Tuple[] = [];
  const target: AutoMovieVector3Tuple[] = [];
  for (const [from, to] of pairs) for (const side of Math.abs(from[0]) < 1e-6 ? [1] : [1, -1]) {
    source.push([side * METRES * from[0], METRES * from[1], METRES * from[2]]);
    target.push([side * METRES * to[0], METRES * to[1], METRES * to[2]]);
  }
  const { map } = prepareHumanThinPlateSpline(source, target, 3);
  return (point) => {
    const [x, y, z] = map(V.scale(point, METRES), [0, 0, 0]);
    return [x! / METRES, y! / METRES, z! / METRES];
  };
}

/**
 * Look for the skin along one axis from a place on the other two: Newton's
 * method on the place and the direction, from the nearest point of a net.
 */
function prepareLook(
  tube: IHumanLimbTube, carry: IHumanHead["carry"], net: INet, [a, b, along]: readonly [0 | 1 | 2, 0 | 1 | 2, 0 | 1 | 2],
): (first: number, second: number) => number {
  const nodes: { readonly place: number; readonly turn: number; readonly at: AutoMovieVector3Tuple }[] = [];
  for (let place: number = net.from; place < net.to; place += net.step)
    for (let turn: number = net.turns[0]; turn <= net.turns[1]; turn += net.turn) nodes.push({ place, turn, at: carry(tube.at(place, turn)) });
  return (first, second) => {
    const away = (at: AutoMovieVector3Tuple): number => AutoMovieGeometryMath.hypot(at[a] - first, at[b] - second);
    let { place, turn, at } = nodes.reduce((best, node) => (away(node.at) < away(best.at) ? node : best));
    for (let round: number = 0; round < ROUNDS && away(at) > 1e-4; ++round) {
      const byPlace: AutoMovieVector3Tuple = V.scale(V.sub(carry(tube.at(place + 1e-4, turn)), at), 1e4);
      const byTurn: AutoMovieVector3Tuple = V.scale(V.sub(carry(tube.at(place, turn + 1e-2)), at), 1e2);
      const [x, y]: [number, number] = [first - at[a], second - at[b]];
      const area: number = byPlace[a] * byTurn[b] - byPlace[b] * byTurn[a];
      if (Math.abs(area) < 1e-9) break;
      place += Math.max(-net.step, Math.min(net.step, (x * byTurn[b] - y * byTurn[a]) / area));
      turn += Math.max(-net.turn, Math.min(net.turn, (byPlace[a] * y - byPlace[b] * x) / area));
      at = carry(tube.at(place, turn));
    }
    return at[along];
  };
}
