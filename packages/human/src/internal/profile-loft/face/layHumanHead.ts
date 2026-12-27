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
import { closeHumanHead } from "./closeHumanHead";
import { indexHumanHeadSamples } from "./indexHumanHeadSamples";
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
/** Place of the form between the pogonion and the menton, and the drop of a circle's 45-degree point under its foremost one, per radius. */
const CHIN: { readonly place: number; readonly drop: number } = { place: 1.38, drop: 1 - Math.SQRT1_2 };
/**
 * Directions and places at which the form lies on the person's own skin already and stays there, so that the ways of the face do not
 * reach it: the neck up to the throat, to the angle of the jaw and to the nape, the side from the tragion up, the head behind the ears,
 * the forehead, and a ring halfway between the widest place and the vertex. The opisthocranion closes it behind.
 */
const STAY: readonly (readonly [turn: number, places: readonly number[]])[] = [
  [90, [0, 0.7, 2.306, 2.45, 2.6]], [69, [2.306]], [60, [0, 0.35, 0.7]], [45, [2.306, 2.6]], [30, [0, 0.5, 1, 1.2]],
  [0, [0, 0.5, 1, 1.2, 1.98, 2.1, 2.2, 2.26, 2.4, 2.6]],
  ...[-30, -60].map((turn) => [turn, [0, 0.5, 1, 1.3, 1.6, 1.9, 2.2]] as const), [-45, [2.6]], [-90, [0, 0.3, 0.6, 0.9, 1.2, 1.52]],
];
/**
 * How much longer than the skin a tape over the top of the head is, women then men. It is drawn over the pressed hair and the roots of the
 * ears (NATICK/TR-88/043).
 *
 * ESTIMATE: the mean tapes of 336.4 and 353.3 mm (Gordon et al. 1989) less the 330.3 and 348.9 of the skin that `layHumanSkull` draws with
 * its usual fullness over a head with the mean breadth and height. Nobody measured both on the same people.
 */
const HAIR: readonly [women: number, men: number] = [6.1, 4.4];
/** Shares of the way from the menton to the throat at which the floor under the chin is held on its line. */
const FLOOR: readonly number[] = [0.08, 0.2, 0.35, 0.5, 0.62, 0.75, 0.88];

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
/** Squared millimetres within which the last step may follow the tangent of the skin. */
const TANGENT_SQUARED: number = 1e-3;
/** Precision in bones of a section at a given height. */
const SECTION: number = 1e-6;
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
  const { laid, vault, back, widest }: ReturnType<typeof layHumanSkull> = layHumanSkull(form, bones, brow, eye[1] + above, head, neck, measures.sex, {
    ...(deepBelow !== undefined && { up: ear[1] - deepBelow }), ...(deepBehind !== undefined && { ahead: ear[2] - deepBehind }),
  }, ear, arc === undefined ? undefined : arc - HAIR[measures.sex === "female" ? 0 : 1]);
  const sections: IHumanLimbTube = prepareHumanLimbTube(
    laid,
    bones,
    [0, 0, 1],
    { ...measures, headCircumference: head.circumference },
    noteHumanGirths(notes, "head"),
  );
  const skin: IHumanLimbTube["at"] = (place, turn) => vault(sections.at(place, turn));
  // The bone ends behind the centre of the vault. Hold the ellipsoid's
  // pole, rather than the point on a fixed section close to that pole.
  const vertex: AutoMovieVector3Tuple = [0, eye[1] + above, back.middle];
  const sitesOn = (at: IHumanLimbTube["at"]): ISites =>
    Object.fromEntries(Object.entries(HUMAN_HEAD_SITES.landmarks).map(([name, { place, direction }]) =>
      [name, name === "vertex" ? vertex : at(place, direction)])) as ISites;
  const { goals, stomion, pronasale, tragion, throat: throatPlace } = measureHumanHead(
    sitesOn(skin), eye, readHumanJoint(joints, "rightEye"), skeleton, points, neck, measures, head, notes,
  );
  const closed: ReturnType<typeof closeHumanHead> = closeHumanHead(skin, back, {
    tragion, gonion: goals.gonion!, menton: goals.menton!, cervical: goals.cervical!, throatPlace,
  });
  const tube: IHumanLimbTube = { ...sections, at: closed((point) => point) };
  const own: ISites = sitesOn(tube.at);
  const along = (place: number, turn: number): number | undefined =>
    turn === 90 ? place : turn === -90 || turn === 270 ? 2 * tube.reach.to - place : undefined;
  const pairs: IPair[] = Object.entries(goals).map(([name, goal]) => {
    const { place, direction } = HUMAN_HEAD_SITES.landmarks[name as keyof ISites];
    return [own[name as keyof ISites], goal, along(place, direction)];
  });
  pairs.push([inside(HUMAN_HEAD_SITES.eye), eye]);
  // A smooth map runs on with the slope between two places. The nasion and the eyes lie close under the forehead, and the jaw over the neck.
  for (const [turn, places] of STAY) for (const place of places) {
    const at: AutoMovieVector3Tuple = median(tube.at(place, turn), turn);
    pairs.push([at, at, along(place, turn)]);
  }
  // Half a bone need not mean half the height on the throat. In a
  // child's short neck two fixed places can then almost coincide.
  const throat = (place: number): number => tube.at(place, 90)[1];
  const middle: number = (throat(0) + throat(0.7)) / 2;
  const held: number = AutoMovieGeometryMath.bracketedRoot((place) => throat(place) - middle, 0, 0.7, SECTION);
  const point = median(tube.at(held, 90), 90);
  pairs.push([point, point, held]);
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
  const carry: IHumanHead["carry"] = prepareCarry(pairs, REACH * widestGap(pairs), notes);
  const at: IHumanHead["at"] = closed(carry);
  const span: number = Math.max(SPAN_BOUNDS[0], Math.min(SPAN_BOUNDS[1], SPAN_SHARE * head.height));
  const front: IHumanHead["front"] = prepareLook(at, NET, [0, 1, 2]);
  // Keep the support of the form at the base of the vault. The eurion
  // itself lies on the finished side at the height used by the skull,
  // which changes with the height of the ear on this person.
  const level = (place: number): number => at(place, 0)[1] - widest;
  const side: number = AutoMovieGeometryMath.bracketedRoot(level, 2, tube.reach.to, SECTION);
  const heldSites: ISites = Object.fromEntries(Object.entries(own).map(([name, place]) => [name, carry(place)])) as ISites;
  const landmarks: ISites = { ...heldSites, eurion: at(side, 0) };
  const nose: IHumanNose = layHumanNose({ ...landmarks, pronasale }, measures.sex, head.face.nose, front);
  return {
    tube, carry, at, stomion, tragion, front, nose, landmarks: { ...landmarks, pronasale, alare: nose.alare },
    steep: (left, height) => Math.min(STEEPEST, AutoMovieGeometryMath.hypot(1,
      (front(left + span, height) - front(Math.max(0, left - span), height)) / (2 * span),
      (front(left, height + span) - front(left, height - span)) / (2 * span))),
    side: prepareLook(at, BESIDE, [1, 2, 0]),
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
  // Only a refused solve needs the closest pair. Record the requested
  // shifts too, since coincident sites can prescribe different motions.
  let closest: number = Infinity;
  let pair: string = "";
  for (let i = 1; i < places.length; ++i) for (let j = 0; j < i; ++j) {
    const gap = V.norm(V.sub(places[i]!, places[j]!));
    if (gap < closest) {
      closest = gap;
      pair = `${places[j]} and ${places[i]}, shifts ${shifts[j]} and ${shifts[i]}`;
    }
  }
  notes.push(...solved.errors.map(({ reason }) => ({
    node: "head", contract: "a map from the form to the person",
    detail: `${reason} The form is drawn without the map. Reach ${reach} mm, closest sites ${closest} mm apart: ${pair}.`,
  })));
  return (point) => point;
}

/**
 * Look for the skin along one axis from a place on the other two: Newton's
 * method on the place and the direction, from the nearest point of a net.
 *
 * Each step corrects the slopes of the skin by what it brought (Broyden 1965), so a round
 * reads the skin once. The slopes are read again only where a step came no nearer.
 */
function prepareLook(
  skin: IHumanHead["at"], net: INet, [a, b, along]: readonly [0 | 1 | 2, 0 | 1 | 2, 0 | 1 | 2],
): (first: number, second: number) => number {
  // Reading landmarks alone needs neither search net. Each direction
  // samples its own section grid once when a surface point is requested.
  type INode = { readonly place: number; readonly turn: number; readonly at: AutoMovieVector3Tuple };
  type ISlopes = { readonly byPlace: AutoMovieVector3Tuple; readonly byTurn: AutoMovieVector3Tuple };
  function sample(): (first: number, second: number) => INode {
    const grid: INode[] = [];
    for (let place: number = net.from; place < net.to; place += net.step)
      for (let turn: number = net.turns[0]; turn <= net.turns[1]; turn += net.turn)
        grid.push({ place, turn, at: skin(place, turn) });
    const find = indexHumanHeadSamples(grid.map(({ at }) => at), a, b);
    return (first, second) => grid[find(first, second)]!;
  }
  let find: ReturnType<typeof sample> | undefined;
  return (first, second) => {
    find ??= sample();
    const away = (at: AutoMovieVector3Tuple): number => {
      const [x, y]: [number, number] = [at[a] - first, at[b] - second];
      return x * x + y * y;
    };
    let nearest: INode = find(first, second);
    let nearestAway: number = away(nearest.at);
    const slopesAt = ({ place, turn, at }: INode): ISlopes => ({
      byPlace: V.scale(V.sub(skin(place + 1e-4, turn), at), 1e4), byTurn: V.scale(V.sub(skin(place, turn + 1e-2), at), 1e2),
    });
    /** Ways along the place and the direction that lead from a point to the wanted one, as far as its slopes tell. */
    const wayFrom = ({ at }: INode, { byPlace, byTurn }: ISlopes): readonly [number, number] | undefined => {
      const [x, y]: [number, number] = [first - at[a], second - at[b]];
      const area: number = byPlace[a] * byTurn[b] - byPlace[b] * byTurn[a];
      return Math.abs(area) < 1e-9 ? undefined : [(x * byTurn[b] - y * byTurn[a]) / area, (byPlace[a] * y - byPlace[b] * x) / area];
    };
    let slopes: ISlopes = slopesAt(nearest);
    let fresh: boolean = true;
    let share: number = 1;
    let last: number = Infinity;
    // Beyond the outline of the face no round comes nearer any more, and the nearest place stands.
    for (let round: number = 0; round < ROUNDS && nearestAway > CLOSE * CLOSE && last > CLOSE; ++round) {
      const way: readonly [number, number] | undefined = wayFrom(nearest, slopes);
      if (!way) break;
      const [up, over]: [number, number] = [share * Math.max(-net.step, Math.min(net.step, way[0])), share * Math.max(-net.turn, Math.min(net.turn, way[1]))];
      const next: INode = { place: nearest.place + up, turn: nearest.turn + over, at: skin(nearest.place + up, nearest.turn + over) };
      const moved: AutoMovieVector3Tuple = V.sub(next.at, nearest.at);
      const now: number = away(next.at);
      if (now < nearestAway) {
        last = V.norm(moved);
        // A step of the net is one unit along either way.
        const [p, t]: [number, number] = [up / net.step, over / net.turn];
        const missed: AutoMovieVector3Tuple = V.scale(V.sub(moved, V.combine([[up, slopes.byPlace], [over, slopes.byTurn]])), 1 / (p * p + t * t));
        slopes = { byPlace: V.add(slopes.byPlace, V.scale(missed, p / net.step)), byTurn: V.add(slopes.byTurn, V.scale(missed, t / net.turn)) };
        [nearest, nearestAway, fresh, share] = [next, now, false, 1];
      } else if (fresh) share /= 4;
      else [slopes, fresh] = [slopesAt(nearest), true];
    }
    // The short way that is left goes along the slope of the skin.
    const rest: readonly [number, number] | undefined = nearestAway < TANGENT_SQUARED ? wayFrom(nearest, slopes) : undefined;
    return nearest.at[along] + (rest ? rest[0] * slopes.byPlace[along] + rest[1] * slopes.byTurn[along] : 0);
  };
}
