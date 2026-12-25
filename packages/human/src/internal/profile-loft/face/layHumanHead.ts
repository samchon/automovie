import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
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
/** Places of the neck that keep to the trunk's bones, and the directions of the points held there. */
const HELD: readonly number[] = [-0.1, 0.35, 0.8];
const ROUND: readonly number[] = [-90, -30, 30, 90];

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
/** Half the way over which the slope of the face is read, in millimetres, and the steepest one that counts: the side of the nose. */
const SPAN: number = 0.5;
const STEEPEST: number = 4;

/**
 * Lay the head of one person on the neck's joints and the eyes.
 *
 * The form gives every head the same anatomy in the size of the person's girths.
 * One smooth spline then takes its landmarks to the places that the person's own
 * lengths and breadths give them.
 *
 * @param joints Joints of the person, in millimetres: left, up and forward.
 * @param notes Takes what the head does not reach.
 */
export function layHumanHead(
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>, measures: IAutoMovieHumanBodyMeasures, head: IAutoMovieHumanHeadIdentity,
  notes: IAutoMovieConstructionDiagnostic[], form: IHumanLimbForm = HUMAN_HEAD_FORM,
): IHumanHead {
  const neck: AutoMovieVector3Tuple = readHumanJoint(joints, "neck");
  const eye: AutoMovieVector3Tuple = readHumanJoint(joints, "leftEye");
  const inside = ({ up, ahead }: { readonly up: number; readonly ahead: number }): AutoMovieVector3Tuple =>
    [0, eye[1] + up * head.height, eye[2] + ahead * head.length];
  const tube: IHumanLimbTube = prepareHumanLimbTube(form,
    [neck, placeHumanNeckMiddle(neck, readHumanJoint(joints, "atlas")), inside(HUMAN_HEAD_SITES.sella), inside(HUMAN_HEAD_SITES.crown)], [0, 0, 1],
    { ...measures, headCircumference: head.circumference }, noteHumanGirths(notes, "head"));
  const own: ISites = Object.fromEntries(Object.entries(HUMAN_HEAD_SITES.landmarks)
    .map(([name, { place, direction }]) => [name, tube.at(place, direction)])) as ISites;
  const { goals, stomion, tragion } = measureHumanHead(own, eye, measures, head);
  const pairs: IPair[] = Object.entries(goals)
    .map(([name, goal]) => [own[name as keyof ISites], goal]);
  pairs.push([[HUMAN_HEAD_SITES.eye * head.length, eye[1], eye[2]], eye]);
  const chinFloor: number = goals.menton![1] - 0.02 * head.height;
  for (const place of HELD) for (const turn of ROUND) {
    const [x, y, z]: AutoMovieVector3Tuple = tube.at(place, turn);
    // Do not pin anterior/lateral neck stations at or above the chin level: on
    // short or thick necks whose cervical axis tilts back, pinning above menton
    // forces the TPS to fold the lower face through the neck.
    if (turn > -90 && y > chinFloor) continue;
    const held: AutoMovieVector3Tuple = [Math.abs(turn) === 90 ? 0 : x, y, z];
    pairs.push([held, held]);
  }
  const carry: IHumanHead["carry"] = prepareCarry(pairs);
  const front: IHumanHead["front"] = prepareLook(tube, carry, NET, [0, 1, 2]);
  return {
    tube, carry, stomion, tragion, front,
    steep: (left, height) => Math.min(STEEPEST, Math.hypot(1,
      (front(left + SPAN, height) - front(Math.max(0, left - SPAN), height)) / (2 * SPAN),
      (front(left, height + SPAN) - front(left, height - SPAN)) / (2 * SPAN))),
    side: prepareLook(tube, carry, BESIDE, [1, 2, 0]),
    landmarks: Object.fromEntries(Object.entries(own).map(([name, place]) => [name, carry(place)])) as ISites,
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
    const away = (at: AutoMovieVector3Tuple): number => Math.hypot(at[a] - first, at[b] - second);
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
