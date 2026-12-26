import {
  AutoMovieGeometryMath,
  AutoMovieGeometryScatteredFieldOperations,
  AutoMovieGeometrySolidVector as V,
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
import { humanBitragionBreadth } from "../../head/head-landmarks/humanBitragionBreadth";
import { humanHeadLandmarksOf } from "../../head/head-landmarks/humanHeadLandmarksOf";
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
import { layHumanNose } from "./layHumanNose";
import { layHumanSkull } from "./layHumanSkull";
import { measureHumanHead } from "./measureHumanHead";

type ISites = Omit<IHumanHead["landmarks"], "pronasale" | "alare">;
/** `along` places it on the outline of the median plane, up the front and down the back. A place beside that plane has none. */
type IPair = readonly [from: AutoMovieVector3Tuple, to: AutoMovieVector3Tuple, along?: number];

/**
 * How far a held place moves the skin round it, as a share of the widest gap between two that
 * follow each other on the median outline.
 *
 * Halfway across that gap each of the two then still moves the skin by a third of its own way, so
 * that it runs over from one to the other. A shorter reach would leave the skin between them where
 * it was and bend it at both. No skin turns over while the longest way stays below 0.23 of the reach.
 */
const REACH: number = 1.5;
/** Where the skin follows the neck, as shares of the way from its joint up to the head. */
const HELD: readonly number[] = [0, 0.35, 0.7];
/** The same behind, up to the nape. The neck of a heavy person bends within a few millimetres there, and places farther apart would let the skin swing past the bend. */
const BACK: readonly number[] = [0, 0.1, 0.2, 0.28, 0.35, 0.42, 0.5, 0.6, 0.7, 0.85, 1];
/**
 * In which directions it does so before the nape. Under the jaw's angle it stays on the neck up to near the border of the jaw, and behind
 * it up to the height of the angle. The neck turns from its side to its back within a sixth of a turn, so the skin is held closer there,
 * and the form is hollow under the angle, so it is held closer over one another beside it. Before the angle the throat begins lower.
 */
const ROUND: readonly (readonly [turn: number, shares: readonly number[]])[] = [
  [-60, [...HELD, 0.52, 1]], ...[-40, -20].map((turn) => [turn, [...HELD, 0.52, 0.61, 0.78, 0.85, 1]] as const),
  [0, [...HELD, 0.52, 0.61, 0.78, 0.85]], [30, [...HELD, 0.52, 0.61, 0.8]], [60, HELD], [90, HELD],
];
/** Direction from which on the skin leaves the neck at the throat and not at the angle of the jaw. */
const BEFORE: number = 45;
/** Place of the form between the pogonion and the menton, and the drop of a circle's 45-degree point under its foremost one, per radius. */
const CHIN: { readonly place: number; readonly drop: number } = { place: 1.38, drop: 1 - Math.SQRT1_2 };
/**
 * Places and directions in which the skin stays on the vault, which has the person's own length, breadth and height already: the forehead
 * up to halfway to the eurion, the side close over it, which the temple would draw in, and a ring halfway between the widest place and
 * the vertex. The opisthocranion closes it behind.
 */
const VAULT: readonly (readonly [place: number, turn: number])[] = [
  [HUMAN_HEAD_SITES.landmarks.eurion.place, 90], [HUMAN_HEAD_SITES.landmarks.eurion.place, 45], [2.45, 90], [2.4, 0], ...[90, 45, 0, -45].map((turn) => [2.6, turn] as const),
];
/** Places of the side from the height of the tragion up to the eurion. */
const TEMPLE: readonly number[] = [1.98, 2.1, 2.2, 2.26];
/** Places of the neck above its middle, between which its front runs straight. */
const THROAT: readonly [number, number] = [1, 1.5];
/** Shares of the way from the menton to the throat at which the floor under the chin is held on its line. */
const FLOOR: readonly number[] = [0.08, 0.25, 0.5, 0.75, 0.88];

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
/** Most rounds of a look, and the way in millimetres to which it is exact, a hundredth of what the eye sees on a face. */
const ROUNDS: number = 12;
const CLOSE: number = 1e-3;
/** Half the way over which the slope of the face is read at the reference head height, and the steepest one that counts: the side of the nose. */
const REF_HEIGHT: number = 220;
const SPAN_SHARE: number = 0.5 / REF_HEIGHT;
const SPAN_BOUNDS: readonly [min: number, max: number] = [0.3, 0.8];
const STEEPEST: number = 4;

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
 */
export function layHumanHead(
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>, measures: IAutoMovieHumanBodyMeasures, head: IAutoMovieHumanHeadIdentity,
  neck: IHumanNeck, notes: IAutoMovieConstructionDiagnostic[], form: IHumanLimbForm = HUMAN_HEAD_FORM,
): IHumanHead {
  const eye: AutoMovieVector3Tuple = readHumanJoint(joints, "leftEye");
  const skeleton: IHumanSkeletonLaw.IHead = humanHeadJointsOf(measures, head);
  // The eyes divide the height of each head in their own way, a child's far lower than an adult's.
  const above: number = skeleton.crown[1] - skeleton.eyes.left.centre[1];
  const below: number = head.height - above;
  const points: IHumanHeadLandmarks = humanHeadLandmarksOf(measures, head, skeleton);
  const brow: AutoMovieVector3Tuple = [
    0, eye[1] + points.glabella[1] - skeleton.eyes.left.centre[1], eye[2] + points.glabella[0] - skeleton.eyes.left.centre[0],
  ];
  const inside = ({ left = 0, up, ahead }: { readonly left?: number; readonly up: number; readonly ahead: number }): AutoMovieVector3Tuple =>
    [left * head.length, eye[1] + up * (up > 0 ? above : below), brow[2] + ahead * head.length];
  const { neck: root, neckMiddle, sella, crown } = HUMAN_HEAD_SITES;
  const bones: AutoMovieVector3Tuple[] = [root, neckMiddle, sella, crown].map(inside);
  const { cervicalArrowApexBelowTragion: deepBelow, cervicalArrowApexBehindTragion: deepBehind, bitragionCoronalArc: arc }: IAutoMovieHumanHeadIdentity = head;
  const ear: AutoMovieVector3Tuple = [
    humanBitragionBreadth(measures.sex, head) / 2, brow[1] + points.tragion[1] - points.glabella[1], brow[2] + points.tragion[0] - points.glabella[0],
  ];
  const { laid, back, vault }: ReturnType<typeof layHumanSkull> = layHumanSkull(form, bones, brow, eye[1] + above, head, neck, measures.sex, {
    ...(deepBelow !== undefined && { up: ear[1] - deepBelow }), ...(deepBehind !== undefined && { ahead: ear[2] - deepBehind }),
  }, arc === undefined ? undefined : { arc, ear });
  const sections: IHumanLimbTube = prepareHumanLimbTube(
    laid,
    bones,
    [0, 0, 1],
    { ...measures, headCircumference: head.circumference },
    noteHumanGirths(notes, "head"),
  );
  const tube: IHumanLimbTube = { ...sections, at: (place, turn) => vault(sections.at(place, turn)) };
  const own: ISites = Object.fromEntries(Object.entries(HUMAN_HEAD_SITES.landmarks)
    .map(([name, { place, direction }]) => [name, tube.at(place, direction)])) as ISites;
  const { goals, stomion, pronasale, tragion } = measureHumanHead(
    own, eye, skeleton, points, [neck.at(THROAT[0], 90), neck.at(THROAT[1], 90)], measures, head, notes,
  );
  const along = (place: number, turn: number): number | undefined =>
    turn === 90 ? place : turn === -90 || turn === 270 ? 2 * tube.reach.to - place : undefined;
  const pairs: IPair[] = Object.entries(goals).map(([name, goal]) => {
    const { place, direction } = HUMAN_HEAD_SITES.landmarks[name as keyof ISites];
    return [own[name as keyof ISites], goal, along(place, direction)];
  });
  pairs.push([inside(HUMAN_HEAD_SITES.eye), eye]);
  // The nasion and the eyes lie close under the forehead, and a smooth map runs on with the slope between them and the
  // brow. So does it over a neck that is far broader than the form's. The vault stands where the person has it already and stays there.
  const { eurion }: typeof HUMAN_HEAD_SITES.landmarks = HUMAN_HEAD_SITES.landmarks;
  for (const [place, turn] of VAULT) {
    const at: AutoMovieVector3Tuple = median(tube.at(place, turn), turn);
    pairs.push([at, at, place === eurion.place ? along(place, turn) : undefined]);
  }
  // From the widest place down to the tragion the side runs in one round, a quarter ellipse through both measured breadths. The
  // sections between them follow the tape of the head, which knows neither, and would leave a ledge at the vault.
  const [, crest]: AutoMovieVector3Tuple = own.eurion;
  const narrow: number = Math.min(1, tragion[0] / own.eurion[0]);
  for (const place of TEMPLE) {
    const [, y, z]: AutoMovieVector3Tuple = tube.at(place, 0);
    const down: number = (crest - y) / (crest - tragion[1]);
    pairs.push([tube.at(place, 0), [own.eurion[0] * Math.sqrt(Math.max(0, 1 - (1 - narrow * narrow) * down * down)), y, z]]);
  }
  // The chin turns from the pogonion to the menton in a quarter circle.
  const [, chinUp, chinAhead] = goals.pogonion!;
  const radius: number = chinUp - goals.menton![1];
  pairs.push([tube.at(CHIN.place, 90), [0, chinUp - (1 - CHIN.drop) * radius, chinAhead - CHIN.drop * radius], along(CHIN.place, 90)]);
  // The floor under the chin runs straight between its ends, so the line of its inclination touches it all along.
  const { menton, cervical } = HUMAN_HEAD_SITES.landmarks;
  const under: number[] = [0, ...FLOOR, 1].map((share) => menton.place + share * (cervical.place - menton.place));
  const floor: AutoMovieVector3Tuple[] = under.map((place) => tube.at(place, menton.direction));
  const ways: number[] = [0];
  for (let i: number = 1; i < floor.length; ++i) ways.push(ways[i - 1]! + V.norm(V.sub(floor[i]!, floor[i - 1]!)));
  for (let i: number = 1; i <= FLOOR.length; ++i) {
    const share: number = ways[i]! / ways.at(-1)!;
    pairs.push([floor[i]!, V.combine([[1 - share, goals.menton!], [share, goals.cervical!]]), along(under[i]!, menton.direction)]);
  }

  // The back of the form runs into the person's neck already, but rounds the bend at its foot.
  for (const share of BACK) {
    const place: number = share * HUMAN_HEAD_SITES.landmarks.nape.place;
    pairs.push([median(tube.at(place, -90), -90), median(back(place), -90), along(place, -90)]);
  }
  // The skin follows the neck up to the point where the throat begins and up to the jaw's angle at the sides. Each held
  // point of the form goes to the same share of the height up to that end on the person's neck, whose places rise evenly.
  for (const [turn, shares] of ROUND) {
    const end: "cervical" | "gonion" = turn > BEFORE ? "cervical" : "gonion";
    const top: number = goals[end]![1];
    const [[, foot], [, middle]] = [neck.at(0, turn), neck.at(1, turn)];
    const [, low] = tube.at(0, turn);
    for (const share of shares) {
      const place: number = share * HUMAN_HEAD_SITES.landmarks[end].place;
      const from: AutoMovieVector3Tuple = tube.at(place, turn);
      const height: number = foot + (top - foot) * (from[1] - low) / (own[end][1] - low);
      pairs.push([median(from, turn), median(neck.at((height - foot) / (middle - foot), turn), turn), along(place, turn)]);
    }
  }
  const carry: IHumanHead["carry"] = prepareCarry(pairs, REACH * widestGap(pairs), notes);
  const span: number = Math.max(SPAN_BOUNDS[0], Math.min(SPAN_BOUNDS[1], SPAN_SHARE * head.height));
  const front: IHumanHead["front"] = prepareLook(tube, carry, NET, [0, 1, 2]);
  const landmarks: ISites = Object.fromEntries(Object.entries(own).map(([name, place]) => [name, carry(place)])) as ISites;
  const nose: IHumanNose = layHumanNose({ ...landmarks, pronasale }, measures.sex, head.face.nose, front);
  return {
    tube, carry, stomion, tragion, front, nose, landmarks: { ...landmarks, pronasale, alare: nose.alare },
    steep: (left, height) => Math.min(STEEPEST, AutoMovieGeometryMath.hypot(1,
      (front(left + span, height) - front(Math.max(0, left - span), height)) / (2 * span),
      (front(left, height + span) - front(left, height - span)) / (2 * span))),
    side: prepareLook(tube, carry, BESIDE, [1, 2, 0]),
  };
}

/** A point before or behind the bones lies on the median plane, without what rounding leaves of its side. */
function median(point: AutoMovieVector3Tuple, turn: number): AutoMovieVector3Tuple {
  return Math.abs(turn) === 90 ? [0, point[1], point[2]] : point;
}

/** Widest way between two held places that follow each other on the median outline of the form. */
function widestGap(pairs: readonly IPair[]): number {
  const outline: AutoMovieVector3Tuple[] = pairs
    .flatMap(([from, , along]) => along === undefined ? [] : [{ from, along }])
    .sort((a, b) => a.along - b.along).map(({ from }) => from);
  return Math.max(...outline.slice(1).map((from, i) => V.norm(V.sub(from, outline[i]!))));
}

/** The smooth map that takes the first place of each pair and its reflection to the second one, and nothing beyond the reach. */
function prepareCarry(pairs: readonly IPair[], reach: number, notes: IAutoMovieConstructionDiagnostic[]): IHumanHead["carry"] {
  const places: AutoMovieVector3Tuple[] = [];
  const shifts: AutoMovieVector3Tuple[] = [];
  for (const [from, to] of pairs) for (const side of Math.abs(from[0]) < 1e-6 ? [1] : [1, -1]) {
    const [x, y, z]: AutoMovieVector3Tuple = V.sub(to, from);
    places.push([side * from[0], from[1], from[2]]);
    shifts.push([side * x, y, z]);
  }
  const prepared = AutoMovieGeometryScatteredFieldOperations.prepareScatteredField({ places, reach });
  const solved = prepared.success ? prepared.value.solve(places.map((_, i) => i), shifts) : prepared;
  if (solved.success) return (point) => V.add(point, solved.value.at(point));
  notes.push(...solved.errors.map(({ reason }) => ({ node: "head", contract: "a map from the form to the person", detail: `${reason} The form is drawn without the map.` })));
  return (point) => point;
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
    let nearest: AutoMovieVector3Tuple = at;
    let last: number = Infinity;
    // Beyond the outline of the face no round comes nearer any more, and the nearest place stands.
    for (let round: number = 0; round < ROUNDS && bestAway > CLOSE && last > CLOSE; ++round) {
      const byPlace: AutoMovieVector3Tuple = V.scale(V.sub(carry(tube.at(place + 1e-4, turn)), at), 1e4);
      const byTurn: AutoMovieVector3Tuple = V.scale(V.sub(carry(tube.at(place, turn + 1e-2)), at), 1e2);
      const [x, y]: [number, number] = [first - at[a], second - at[b]];
      const area: number = byPlace[a] * byTurn[b] - byPlace[b] * byTurn[a];
      if (Math.abs(area) < 1e-9) break;
      place += Math.max(-net.step, Math.min(net.step, (x * byTurn[b] - y * byTurn[a]) / area));
      turn += Math.max(-net.turn, Math.min(net.turn, (byPlace[a] * y - byPlace[b] * x) / area));
      const next: AutoMovieVector3Tuple = carry(tube.at(place, turn));
      last = V.norm(V.sub(next, at));
      at = next;
      const now: number = away(at);
      if (now < bestAway) [nearest, bestAway] = [at, now];
    }
    return nearest[along];
  };
}
