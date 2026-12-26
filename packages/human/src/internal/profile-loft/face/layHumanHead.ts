import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector as V,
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
/** Cervical stations held to the trunk's `[neck, neckMiddle]` axis across the lower `seatHead` mating band, leaving an elastic sub-jaw TPS buffer below `menton`. */
const HELD: readonly number[] = [-0.1, 0.25, 0.55];
/** Minimum vertical clearance below `menton` as a share of `head.height` before a cervical anchor ring is placed, leaving an elastic sub-jaw TPS buffer. */
const JAW_BUFFER_SHARE: number = 0.1;
const ROUND: readonly number[] = [-90, -30, 30, 90];
/** Upper bound on forward cervical pitch relative to the Frankfort base so extreme neck tilt never folds the throat. */
const MAX_FORWARD_PITCH_DELTA: number = 0.25;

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
 * pitch the chin above the mandibular angle. A single C² triharmonic thin-plate
 * spline carries cranial landmarks to the person's own facial and vault
 * measures while anchoring lower cervical sections onto the person's actual
 * `[neck, neckMiddle]` axis wherever those sections stay clear of the chin and
 * jaw, eliminating mid-neck collar steps and cranial TPS neck distortion.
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
  const tube: IHumanLimbTube = prepareHumanLimbTube(
    form,
    [inside(HUMAN_HEAD_SITES.neck), inside(HUMAN_HEAD_SITES.neckMiddle), inside(HUMAN_HEAD_SITES.sella), inside(HUMAN_HEAD_SITES.crown)],
    [0, 0, 1],
    { ...measures, headCircumference: head.circumference },
    noteHumanGirths(notes, "head"),
  );
  const own: ISites = Object.fromEntries(Object.entries(HUMAN_HEAD_SITES.landmarks)
    .map(([name, { place, direction }]) => [name, tube.at(place, direction)])) as ISites;
  const { goals, stomion, tragion } = measureHumanHead(own, eye, measures, head);
  const pairs: IPair[] = Object.entries(goals)
    .map(([name, goal]) => [own[name as keyof ISites], goal]);
  pairs.push([[HUMAN_HEAD_SITES.eye * head.length, eye[1], eye[2]], eye]);

  // Anchor the lower neck cross-sections onto the person's actual `[neck, neckMiddle]`
  // trunk axis across the `seatHead` mating band so cranial TPS anisotropy never
  // stretches the throat forward or pinches the neck sides inside the trunk.
  // Skip any pin that would intrude into the chin/mandibular region on short or
  // backward-tilted necks (e.g. child, high-BMI builds).
  const cervPitch: number = AutoMovieGeometryMath.atan2(neckMiddle[2] - neck[2], Math.max(1e-3, neckMiddle[1] - neck[1]));
  const cranPitch0: number = AutoMovieGeometryMath.atan2(tube.frame(0).along[2], tube.frame(0).along[1]);
  const safePitch: number = Math.max(Math.min(0, cranPitch0), Math.min(cervPitch, cranPitch0 + MAX_FORWARD_PITCH_DELTA));
  const [cosP, sinP]: [number, number] = [AutoMovieGeometryMath.cos(safePitch), AutoMovieGeometryMath.sin(safePitch)];
  const mentonY: number = goals.menton![1];
  const gonionY: number = goals.gonion![1];
  const jawBuffer: number = Math.min(JAW_BUFFER_SHARE * head.height, 0.35 * Math.max(0, mentonY - neck[1]));
  for (const place of HELD) {
    const cFrame = tube.frame(place);
    const oy: number = neck[1] + place * (neckMiddle[1] - neck[1]);
    if (oy > mentonY - jawBuffer) continue;
    const oz: number = neck[2] + place * (neckMiddle[2] - neck[2]);
    const ring: IPair[] = [];
    for (const turn of ROUND) {
      const raw: AutoMovieVector3Tuple = tube.at(place, turn);
      const [dx, dy, dz]: [number, number, number] = [raw[0] - cFrame.origin[0], raw[1] - cFrame.origin[1], raw[2] - cFrame.origin[2]];
      const localSide: number = dx * cFrame.side[0] + dy * cFrame.side[1] + dz * cFrame.side[2];
      const localFront: number = dx * cFrame.front[0] + dy * cFrame.front[1] + dz * cFrame.front[2];
      const target: AutoMovieVector3Tuple = [Math.abs(turn) === 90 ? 0 : localSide, oy - localFront * sinP, oz + localFront * cosP];
      if (turn > -90 && target[1] >= mentonY) continue;
      if (turn === -90 && target[1] >= gonionY) continue;
      ring.push([[Math.abs(turn) === 90 ? 0 : raw[0], raw[1], raw[2]], target]);
    }
    // Only commit a cervical anchor ring when it stays balanced across both
    // anterior/lateral and posterior faces; a posterior-only partial ring on a
    // short/backward-tilted neck (e.g. high-BMI or child builds) introduces an
    // asymmetric TPS dipole that warps the mastoid and ear region.
    if (ring.length >= 3) pairs.push(...ring);
  }
  const carry: IHumanHead["carry"] = prepareCarry(pairs);
  const span: number = Math.max(SPAN_BOUNDS[0], Math.min(SPAN_BOUNDS[1], SPAN_SHARE * head.height));
  const front: IHumanHead["front"] = prepareLook(tube, carry, NET, [0, 1, 2]);
  return {
    tube, carry, stomion, tragion, front,
    steep: (left, height) => Math.min(STEEPEST, AutoMovieGeometryMath.hypot(1,
      (front(left + span, height) - front(Math.max(0, left - span), height)) / (2 * span),
      (front(left, height + span) - front(left, height - span)) / (2 * span))),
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
  // Reading landmarks alone needs neither search net. Each direction
  // samples its own section grid once when a surface point is requested.
  type INode = { readonly place: number; readonly turn: number; readonly at: AutoMovieVector3Tuple };
  function sample(): INode[] {
    const grid: INode[] = [];
    for (let place: number = net.from; place < net.to; place += net.step)
      for (let turn: number = net.turns[0]; turn <= net.turns[1]; turn += net.turn)
        grid.push({ place, turn, at: carry(tube.at(place, turn)) });
    return grid;
  }
  let grid: INode[] | undefined;
  return (first, second) => {
    grid ??= sample();
    const nodes: INode[] = grid;
    const away = (at: AutoMovieVector3Tuple): number => AutoMovieGeometryMath.hypot(at[a] - first, at[b] - second);
    let best: INode = nodes[0]!;
    let bestAway: number = away(best.at);
    for (let i: number = 1; i < nodes.length; ++i) {
      const node: INode = nodes[i]!;
      const dist: number = away(node.at);
      if (dist < bestAway) {
        best = node;
        bestAway = dist;
      }
    }
    let { place, turn, at } = best;
    for (let round: number = 0; round < ROUNDS && bestAway > 1e-4; ++round) {
      const byPlace: AutoMovieVector3Tuple = V.scale(V.sub(carry(tube.at(place + 1e-4, turn)), at), 1e4);
      const byTurn: AutoMovieVector3Tuple = V.scale(V.sub(carry(tube.at(place, turn + 1e-2)), at), 1e2);
      const [x, y]: [number, number] = [first - at[a], second - at[b]];
      const area: number = byPlace[a] * byTurn[b] - byPlace[b] * byTurn[a];
      if (Math.abs(area) < 1e-9) break;
      place += Math.max(-net.step, Math.min(net.step, (x * byTurn[b] - y * byTurn[a]) / area));
      turn += Math.max(-net.turn, Math.min(net.turn, (byPlace[a] * y - byPlace[b] * x) / area));
      at = carry(tube.at(place, turn));
      bestAway = away(at);
    }
    return at[along];
  };
}
