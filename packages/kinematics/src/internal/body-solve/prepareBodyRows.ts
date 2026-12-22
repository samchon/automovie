import {
  AutoMovieGeometryBodySolveOperations as Solve,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanAnkleDorsiflexion } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieQuaternion as Rotation,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { BODY_LIMBS } from "./BODY_LIMBS";
import { BodyRow } from "./BodyRow";
import type { IBodyDemand } from "./IBodyDemand";
import type { IBodyDrift } from "./IBodyDrift";
import type { prepareBody } from "./prepareBody";
import { prepareBodyCapture } from "./prepareBodyCapture";
import type { prepareBodyFreedoms } from "./prepareBodyFreedoms";
import { RANGE_INSET } from "./RANGE_INSET";
import { turnRateRows } from "./turnRateRows";
import { turnVector } from "./turnVector";

const AXES: readonly Vector[] = [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }];
const COMPONENTS = ["x", "y", "z"] as const;
/** A vector is within its limit when each component is within this share of it. */
const COMPONENT: number = Math.sqrt(1 / 3);

/**
 * Prepare the rows of one instant: the ranges of every joint, the places and
 * attitudes that are held, and the mass centre over what bears it.
 *
 * What the reference already exceeds without a goal behind it, an authored joint
 * or a lean in motion, may stay but not grow. A body on both feet may not even
 * lean into a step.
 *
 * @param freedoms What the holds of the performance leave free. Their variables
 *   follow those of the pose where a hold of this instant is free.
 * @param drift The reference near the instant, null where it is not known.
 */
export function prepareBodyRows({ body, clearance }: Pick<ReturnType<typeof prepareBody>, "body" | "clearance">,
  demand: IBodyDemand, freedoms: ReturnType<typeof prepareBodyFreedoms>, drift: IBodyDrift | null) {
  const pose: Solve.IArticulatedPose = body.open();
  const apart = clearance(pose);
  const { count, ranges } = body;
  const gives: boolean = demand.holds.some(({ terms }) => terms.free.length);
  const width: number = count + (gives ? freedoms.count : 0);
  pose.refer(demand.stated.root, demand.stated.joints);
  const { equal, atMost, preferred } = Solve.ConstrainedRow;
  const { metre, degree } = BodyRow;
  // What the reference takes of each range, and what the solve may take.
  const taken: Float64Array = new Float64Array(ranges.length);
  pose.range(degree, taken, 0);
  // The ankle of a foot that bears nothing bends up less than a loaded one.
  const lowered: Float64Array = new Float64Array(ranges.length);
  for (const [i, { bone, axis, side }] of ranges.entries())
    if (axis === "flexion" && side === "most" && demand.unloaded.has(bone)) {
      const bent: number = demand.stated.joints.find((joint) => joint.bone === bone)?.flexion ?? 0;
      lowered[i] = Math.max(0, degree * (bent - AutoMovieHumanAnkleDorsiflexion.unloaded) - taken[i]!);
      taken[i]! += lowered[i]!;
    }
  const inside: Float64Array = new Float64Array(ranges.length).fill(RANGE_INSET * degree);
  for (const [i, { side }] of ranges.entries()) if (side === "least")
    // A narrow range keeps at least half of its width.
    inside.fill(Math.min(inside[i]!, Math.max(0, -taken[i]! - taken[i + 1]!) / 4), i, i + 2);
  for (const [i, { bone }] of ranges.entries()) if (demand.judged.has(bone) || lowered[i]) taken[i] = -Infinity;
  const held: Float64Array = taken.map((value, i) => Math.max(value, -inside[i]!));
  const entered: Vector = pose.centre();
  pose.refer(demand.root, demand.joints);
  const bearing = demand.support && entered.y > demand.support.height ? demand.support : null;
  const capture = bearing?.standing && drift ? prepareBodyCapture(body, pose, bearing, drift) : null;
  const support = capture ? [] : bearing?.edges ?? [];
  const leans: number[] = support.map(({ normal, offset }) => Math.max(0, dot(normal, entered) - offset));
  const kinds: number[] = ranges.map(() => atMost);
  for (const { exact, attitude } of demand.holds)
    for (let i: number = 0; i < (attitude ? 6 : 3); ++i) kinds.push(exact ? equal : preferred);
  const stretched: number = kinds.length;
  const spans = demand.holds.flatMap(({ limb, bone, terms: { span } }) => limb && span !== null
    ? [{ bone, root: BODY_LIMBS[limb][0], span }] : []);
  kinds.push(...spans.map((): number => atMost));
  const balance: number = kinds.length;
  kinds.push(...support.map((): number => atMost));
  if (demand.airborne) kinds.push(equal, equal, equal);
  const group: Omit<Solve.IConstrainedGroup, "blocks"> = {
    kinds: Uint8Array.from(kinds), values: new Float64Array(kinds.length),
    slopes: new Float64Array(kinds.length * width),
  };
  const { values, slopes } = group;
  // The points of a goal that must meet something, which its frame carries.
  const touches = demand.holds.flatMap(({ bone, exact, goal, terms }, hold) => exact && goal ? goal.contacts.flatMap(({ requested, boundMetres }) => {
    if (boundMetres === null) return [];
    const local: Vector = Rigid.prepareLocalPoint(goal.requested)(requested);
    return [{ bone, local, hold, target: terms.free.length ? null : requested, bound: boundMetres }];
  }) : []);
  /** Where each hold belongs at the freedoms taken last, and how they move it. */
  const places = () => demand.holds.map(({ target, attitude, terms }) =>
    terms.free.length && attitude ? freedoms.place({ position: target, rotation: attitude }, terms.free)
      : { frame: { position: target, rotation: attitude }, screws: [] });
  const joint = (bone: Bone): Vector => pose.frame(bone).position;

  /** Fill the values at a change of the pose. */
  function read(change: Float64Array, from: number): void {
    pose.move(change, from);
    pose.range(degree, values, 0);
    for (let i: number = 0; i < ranges.length; ++i) values[i]! += lowered[i]! - held[i]!;
    let row: number = ranges.length;
    for (const [i, { frame: { position, rotation } }] of places().entries()) {
      const { bone, local } = demand.holds[i]!;
      const point: Vector = pose.point(bone, local);
      for (const axis of COMPONENTS) values[row++] = metre * (point[axis] - position[axis]);
      if (!rotation) continue;
      const turn: Vector = turnVector(rotation, pose.frame(bone).rotation);
      for (const axis of COMPONENTS) values[row++] = degree * turn[axis] / Q.DEG2RAD;
    }
    for (const { bone, root, span } of spans) values[row++] = metre * (V.distance(joint(bone), joint(root)) - span);
    const centre: Vector = pose.centre();
    for (const [i, { normal, offset }] of support.entries())
      values[row++] = metre * (dot(normal, centre) - offset - leans[i]!);
    if (demand.airborne) for (const axis of COMPONENTS) values[row++] = metre * (centre[axis] - entered[axis]);
  }
  /** Fill the slopes at the change read last. */
  function slope(): void {
    slopes.fill(0);
    pose.rangeSlope(degree, slopes, 0, width);
    let row: number = ranges.length * width;
    for (const [i, { frame: { rotation }, screws }] of places().entries()) {
      const { bone, local } = demand.holds[i]!;
      const point: Vector = pose.point(bone, local);
      for (const axis of AXES) {
        pose.pointSlope(bone, point, axis, metre, slopes, row);
        for (const { variable, travel } of screws) slopes[row + count + variable] = -metre * dot(axis, travel);
        row += width;
      }
      if (!rotation) continue;
      const shown: Rotation = pose.frame(bone).rotation;
      const off: Rotation = Q.multiply(shown, Q.inverse(rotation));
      for (const about of turnRateRows(turnVector(rotation, shown))) {
        pose.turnSlope(bone, about, degree, slopes, row);
        for (const { variable, turn } of screws) slopes[row + count + variable] = -degree / Q.DEG2RAD * dot(about, Q.rotateVector(off, turn));
        row += width;
      }
    }
    for (const { bone, root } of spans) {
      const far: Vector = joint(bone), near: Vector = joint(root);
      const away: Vector = V.normalize(V.subtract(far, near));
      pose.pointSlope(bone, far, away, metre, slopes, row);
      pose.pointSlope(root, near, V.scale(away, -1), metre, slopes, row);
      row += width;
    }
    for (const { normal } of support) {
      pose.centreSlope(normal, metre, slopes, row);
      row += width;
    }
    if (demand.airborne) for (const axis of AXES) {
      pose.centreSlope(axis, metre, slopes, row);
      row += width;
    }
  }
  /**
   * The share of what film and range checks admit that each limit takes at a
   * change and its rate. One is the limit. A limit on both sides has a share for
   * each of them.
   */
  function shares(change: Float64Array, rate: Float64Array): Float64Array {
    read(change, 0);
    const list: number[] = [];
    const both = (share: number): void => { list.push(share, -share); };
    for (let i: number = 0; i < ranges.length; ++i)
      list.push((values[i]! + held[i]! - Math.max(0, taken[i]!)) / (degree * Rom.ROM_TOLERANCE));
    let row: number = ranges.length;
    for (const { exact, attitude } of demand.holds) for (const unit of [
      metre * Film.FILM_REFINEMENT, ...(attitude ? [degree * Film.FILM_REFINEMENT_ANGLE] : [])])
      for (let i: number = 0; i < 3; ++i, ++row) if (exact) both(values[row]! / (unit * COMPONENT));
    const placed = gives ? places() : [];
    for (const { bone, local, target, bound, hold } of touches) {
      const point: Vector = pose.point(bone, local);
      const wanted: Vector = target ?? Rigid.preparePoint(placed[hold]!.frame as Frame)(local);
      for (const axis of COMPONENTS) both((point[axis] - wanted[axis]) / (bound * COMPONENT));
    }
    for (let i: number = stretched; i < balance; ++i) list.push(values[i]! / (metre * Film.FILM_REFINEMENT));
    // The edges of a support come and go with the sole, so they count as one limit.
    let over: number = -Infinity;
    for (let i: number = balance; i < balance + support.length; ++i) over = Math.max(over, values[i]!);
    if (support.length) list.push(over / (metre * Film.FILM_REFINEMENT));
    for (let i: number = balance + support.length; i < values.length; ++i) both(values[i]! / (metre * Film.FILM_REFINEMENT * COMPONENT));
    list.push(apart.share());
    if (capture) list.push(capture.share(change, rate));
    return Float64Array.from(list);
  }
  /** The limit that a row belongs to. */
  function name(row: number): string {
    if (row < ranges.length) return `${ranges[row]!.bone}.${ranges[row]!.axis}`;
    let at: number = ranges.length;
    for (const { bone, attitude } of demand.holds) {
      if (row < at + 3) return `${bone}.place`;
      if (attitude && row < at + 6) return `${bone}.attitude`;
      at += attitude ? 6 : 3;
    }
    if (row < balance) return `${spans[row - stretched]!.bone}.span`;
    return row < balance + support.length ? "balance" : "flight";
  }
  return { group, gives, read, slope, shares, name, apart, capture };
}

function dot(a: Vector, b: Vector): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}
