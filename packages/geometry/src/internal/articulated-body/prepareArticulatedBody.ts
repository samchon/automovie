import type {
  AutoMovieClinicalAxis,
  AutoMovieHumanoidBone as Bone,
  IAutoMovieBone,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { humanoidSwingTwistRange } from "../kinematics/swing-twist/humanoidSwingTwistRange";
import { prepareReadSwingTwist } from "../kinematics/swing-twist/prepareReadSwingTwist";
import { prepareSwingTwistRadius } from "../kinematics/swing-twist/prepareSwingTwistRadius";
import { prepareSwingTwistRange } from "../kinematics/swing-twist/prepareSwingTwistRange";
import { SWING_TWIST_RAYS } from "../kinematics/swing-twist/SWING_TWIST_RAYS";
import { prepareAdmitPreparedJointInto } from "../kinematics/forward-kinematics/prepareAdmitPreparedJointInto";
import { DEFAULT_JOINT_AXES } from "../kinematics/joint-axes/DEFAULT_JOINT_AXES";
import { normalizeClinicalJointAxes } from "../kinematics/joint-axes/normalizeClinicalJointAxes";
import { skeletonJointAxes } from "../kinematics/joint-axes/skeletonJointAxes";
import { prepareDecomposeJointRotationOnBasis } from "../kinematics/joint-rotation/prepareDecomposeJointRotationOnBasis";
import { prepareNearestAngleAlias } from "../rotation/rotationOperations";
import type { IArticulatedBody } from "./IArticulatedBody";
import type { IArticulatedBodyProps } from "./IArticulatedBodyProps";

const RADIAN: number = Math.PI / 180;
/** Degrees between two rays of a swing's reach. */
const RAY: number = 360 / SWING_TWIST_RAYS;
const CLINICAL = ["flexion", "abduction", "twist"] as const;
/** Half of the turn that brings a body from upright to lying, degrees. */
const ROOT_TURN: number = 90;
/** The variables of the root, its place and then its turn. */
const ROOT_CHAIN: Int32Array = Int32Array.of(0, 1, 2, 3, 4, 5);

type Order = readonly [AutoMovieClinicalAxis, AutoMovieClinicalAxis, AutoMovieClinicalAxis];

interface IJoint {
  readonly bone: Bone;
  /** Place in the posed arrays. */
  readonly index: number;
  readonly parent: number;
  readonly rest: IAutoMovieBone["rest"];
  /** First variable, or -1 for a joint that keeps its reference. */
  readonly from: number;
  /** Whether the variables turn the joint as a rotation vector. */
  readonly ball: boolean;
  readonly active: readonly AutoMovieClinicalAxis[];
  readonly constraint: IAutoMovieJointConstraint | null;
  /** Greatest swing in degrees, or null when the joint limits only its angles. */
  readonly swing: number | null;
  readonly order: Order;
  /** Unit direction of a growing clinical angle, by axis. */
  readonly directions: Readonly<Record<AutoMovieClinicalAxis, Vector>>;
  readonly neutral: Readonly<Record<AutoMovieClinicalAxis, number>>;
  compose(rows: Float64Array, at: number, f: number | null, a: number | null, t: number | null): void;
  decompose(rotation: IAutoMovieQuaternion): Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>;
  /** First of its ranges. */
  readonly limit: number;
  readonly gate: IGate | null;
}

interface IGate {
  readonly long: Vector;
  readonly e1: Vector;
  readonly e2: Vector;
  readonly sense: number;
  read: ReturnType<typeof prepareReadSwingTwist>;
  radius(azimuth: number): number;
  alias(angle: number): number;
}

/**
 * Prepare a skeleton as a reference plus a scaled change, with exact slopes.
 *
 * A point of a bone moves with every joint above it by `w x (p - o)`, the
 * world-aligned Jacobian of Pinocchio (`stack-of-tasks/pinocchio@b4a22836a5`,
 * BSD-2-Clause, `algorithm/frames.hxx:164-174`), and the mass centre with the
 * moment of the mass each joint carries (`algorithm/center-of-mass.hxx:43-54`).
 * A joint limited by swing and twist changes by a rotation vector, which has
 * no singular direction within its range. Every other joint changes in its
 * clinical angles, where its limits are straight. The swing and twist rates
 * are those of Dobrowolski, Swing-twist decomposition in Clifford algebra
 * (2015), and of the direction `d` that the rotation carries.
 *
 * @param props The skeleton, the joints that may change and the mass they carry.
 */
export function prepareArticulatedBody(props: IArticulatedBodyProps): IArticulatedBody {
  const { skeleton, segments } = props;
  const axesOf = skeletonJointAxes(skeleton, props.jointAxes);
  const ordered: IAutoMovieBone[] = [];
  const placed: Set<Bone> = new Set();
  while (ordered.length < skeleton.bones.length) {
    const before: number = ordered.length;
    for (const bone of skeleton.bones)
      if (!placed.has(bone.bone) && (bone.parent === null || placed.has(bone.parent))) {
        ordered.push(bone);
        placed.add(bone.bone);
      }
    if (ordered.length === before) throw new RangeError("A skeleton's parents form a cycle.");
  }
  const indices: Map<Bone, number> = new Map(ordered.map(({ bone }, i) => [bone, i]));
  const size: number = ordered.length;
  // The share of the body's mass that lies at or below each bone.
  const total: number = segments.reduce((sum, { mass }) => sum + mass, 0);
  const carried: Float64Array = new Float64Array(size);
  for (const { bone, mass } of segments)
    for (let at: number = indices.get(bone)!; at >= 0; at = parentOf(at)) carried[at]! += mass / total;
  function parentOf(at: number): number {
    const { parent } = ordered[at]!;
    return parent === null ? -1 : indices.get(parent)!;
  }

  const scales: number[] = [props.stride, props.stride, props.stride, ROOT_TURN, ROOT_TURN, ROOT_TURN];
  const variables: { bone: Bone | null; axis: 0 | 1 | 2 }[] = [0, 1, 2, 0, 1, 2]
    .map((axis) => ({ bone: null, axis: axis as 0 | 1 | 2 }));
  const ranges: { bone: Bone; axis: "flexion" | "abduction" | "twist" | "swing"; side: "least" | "most" }[] = [];
  const joints: IJoint[] = ordered.map(({ bone, rest }, index): IJoint => {
    const axes = axesOf[bone] ?? DEFAULT_JOINT_AXES;
    const basis = normalizeClinicalJointAxes(axes, "articulated body");
    const frame = props.restFrames[bone];
    const constraint = props.constraint(bone);
    const free: boolean = props.bones.has(bone) && constraint !== null && carried[index]! > 0;
    const ball: boolean = free && !!constraint!.swingTwist;
    const active = !free ? [] : CLINICAL.filter((axis) => constraint![axis] !== null);
    const from: number = active.length ? variables.length : -1;
    const limit: number = ranges.length;
    const root: number = Math.sqrt(carried[index]!);
    const half = (axis: AutoMovieClinicalAxis): number => {
      const range = axis === "twist" && constraint!.swingTwist ? constraint!.swingTwist.twist : constraint![axis]!;
      return (range.max - range.min) / 2;
    };
    let gate: IGate | null = null;
    if (ball) {
      const mean: number = (half("flexion") + half("abduction") + half("twist")) / 3;
      for (const axis of [0, 1, 2] as const) {
        variables.push({ bone, axis });
        scales.push(mean / root);
      }
      ranges.push({ bone, axis: "swing", side: "most" }, { bone, axis: "twist", side: "least" },
        { bone, axis: "twist", side: "most" });
      const range = axes === props.jointAxes[bone] ? humanoidSwingTwistRange(bone, constraint!)!
        : prepareSwingTwistRange(bone, { axes, frame }, constraint!);
      gate = {
        long: range.swing.u, e1: range.swing.e1, e2: range.swing.e2, sense: frame?.twist?.sign ?? 1,
        read: prepareReadSwingTwist(range), radius: prepareSwingTwistRadius(range),
        alias: prepareNearestAngleAlias(constraint!.swingTwist!.twist),
      };
    } else for (const axis of active) {
      variables.push({ bone, axis: CLINICAL.indexOf(axis) as 0 | 1 | 2 });
      scales.push(half(axis) / root);
      ranges.push({ bone, axis, side: "least" }, { bone, axis, side: "most" });
    }
    const swing: number | null = constraint?.swingDeg ?? null;
    if (!ball && active.length && swing !== null)
      ranges.push({ bone, axis: "swing", side: "most" });
    const direct = (axis: AutoMovieClinicalAxis): Vector => {
      const sign: number = frame?.[axis]?.sign ?? 1;
      const { x, y, z } = basis[axis];
      return { x: x / sign, y: y / sign, z: z / sign };
    };
    return {
      bone, index, parent: parentOf(index), rest, from, ball, active, constraint, swing, limit, gate,
      order: basis.rotationOrder === "flexion-abduction-twist" ? ["flexion", "abduction", "twist"]
        : basis.twistPlacement === "distal" ? ["abduction", "flexion", "twist"] : ["twist", "abduction", "flexion"],
      directions: { flexion: direct("flexion"), abduction: direct("abduction"), twist: direct("twist") },
      neutral: { flexion: frame?.flexion?.neutral ?? 0, abduction: frame?.abduction?.neutral ?? 0,
        twist: frame?.twist?.neutral ?? 0 },
      compose: prepareAdmitPreparedJointInto({ axes: basis, basis, frame }),
      decompose: prepareDecomposeJointRotationOnBasis(basis, frame,
        constraint ? { bone, constraint } : undefined),
    };
  });
  const count: number = variables.length;
  const movable: readonly IJoint[] = joints.filter(({ from }) => from >= 0);
  // The variables that move each bone, the root's six first. A turn carries the axes of all that follow it.
  const chains: Int32Array[] = [];
  for (const { index, from, ball, active, order } of joints) {
    const parent: number = parentOf(index);
    const own: number[] = from < 0 ? [] : ball ? [from, from + 1, from + 2]
      : order.flatMap((axis) => active.includes(axis) ? [from + active.indexOf(axis)] : []);
    chains.push(Int32Array.from([...parent < 0 ? [0, 1, 2, 3, 4, 5] : chains[parent]!, ...own]));
  }
  const owner: Int32Array = new Int32Array(count).fill(-1);
  /** The first variable of the rotation vector that a variable belongs to, or -1. */
  const vector: Int32Array = new Int32Array(count).fill(-1).fill(3, 3, 6);
  for (const { index, from, ball, active } of movable)
    for (let i: number = 0; i < (ball ? 3 : active.length); ++i) {
      owner[from + i] = index;
      if (ball) vector[from + i] = from;
    }
  const masses = segments.map(({ bone, mass, centre }) => ({ index: indices.get(bone)!, share: mass / total, centre }));

  function open(): IArticulatedBody.IPose {
    /** World placement of each bone: position, then rotation. */
    const world: Float64Array = new Float64Array(size * 7);
    /** Reference and shown rotation of each joint in its rest frame. */
    const reference: Float64Array = new Float64Array(size * 4);
    const shown: Float64Array = new Float64Array(size * 4);
    const entered: (number | null)[] = new Array(size * 3).fill(null);
    const angles: (number | null)[] = new Array(size * 3).fill(null);
    /** World axis of each turning variable, per radian. */
    const axes: Float64Array = new Float64Array(count * 3);
    const base: Float64Array = new Float64Array(7);
    const change: Float64Array = new Float64Array(count);
    /** Mass share and moment at or below each bone. */
    const moments: Float64Array = new Float64Array(size * 4);
    const turn: Float64Array = new Float64Array(4);
    const slot = new Float64Array(3);
    /** For each turning variable how it sweeps what it carries, and the force times its axis. */
    const sweeps: Float64Array = new Float64Array(count * 3);
    const leans: Float64Array = new Float64Array(count * 3);

    function refer(root: IAutoMovieRigidTransform, list: readonly IAutoMovieJointPose[]): void {
      base.set([root.position.x, root.position.y, root.position.z,
        root.rotation.x, root.rotation.y, root.rotation.z, root.rotation.w]);
      const given = new Map(list.map((joint) => [joint.bone, joint]));
      for (const { bone, index, compose, neutral, active } of joints) {
        const joint = given.get(bone);
        for (const [i, axis] of CLINICAL.entries())
          entered[index * 3 + i] = joint?.[axis] ?? (active.includes(axis) ? neutral[axis] : null);
        compose(reference, index * 4, entered[index * 3]!, entered[index * 3 + 1]!, entered[index * 3 + 2]!);
      }
      move(new Float64Array(count), 0);
    }

    function toward(root: IAutoMovieRigidTransform, list: readonly IAutoMovieJointPose[], out: Float64Array): void {
      const given = new Map(list.map((joint) => [joint.bone, joint]));
      out[0] = root.position.x - base[0]!; out[1] = root.position.y - base[1]!; out[2] = root.position.z - base[2]!;
      const { x, y, z, w } = root.rotation;
      logarithm(Float64Array.of(x, y, z, w), 0, base, 3, out, 3);
      const other: Float64Array = new Float64Array(4);
      for (const { bone, index, compose, neutral, active, ball, from } of movable) {
        const joint = given.get(bone);
        const goal = CLINICAL.map((axis) => joint?.[axis] ?? (active.includes(axis) ? neutral[axis] : null));
        if (ball) {
          compose(other, 0, goal[0]!, goal[1]!, goal[2]!);
          logarithm(other, 0, reference, index * 4, out, from);
        } else for (const [i, axis] of active.entries()) {
          const place: number = CLINICAL.indexOf(axis);
          const by: number = goal[place]! - entered[index * 3 + place]!;
          out[from + i] = by - 360 * Math.round(by / 360);
        }
      }
      for (let i: number = 0; i < count; ++i) out[i]! /= scales[i]!;
    }

    function move(values: Float64Array, start: number): void {
      for (let i: number = 0; i < count; ++i) change[i] = values[start + i]! * scales[i]!;
      let px: number = base[0]! + change[0]!, py: number = base[1]! + change[1]!, pz: number = base[2]! + change[2]!;
      exponential(change[3]! * RADIAN, change[4]! * RADIAN, change[5]! * RADIAN, turn);
      const root: Float64Array = new Float64Array(4);
      product(turn, 0, base, 3, root, 0);
      for (let i: number = 0; i < 3; ++i) {
        leftColumn(change[3]! * RADIAN, change[4]! * RADIAN, change[5]! * RADIAN, i, slot);
        axes.set(slot, (3 + i) * 3);
      }
      const carry: Float64Array = new Float64Array(4);
      for (const joint of joints) {
        const { index, parent, rest, from, ball, active } = joint;
        const at: number = index * 7;
        if (parent < 0) carry.set(root);
        else {
          carry.set(world.subarray(parent * 7 + 3, parent * 7 + 7));
          px = world[parent * 7]!; py = world[parent * 7 + 1]!; pz = world[parent * 7 + 2]!;
        }
        rotate(carry, 0, rest.translation.x, rest.translation.y, rest.translation.z, slot);
        if (parent < 0) { px = base[0]! + change[0]!; py = base[1]! + change[1]!; pz = base[2]! + change[2]!; }
        world[at] = px + slot[0]!; world[at + 1] = py + slot[1]!; world[at + 2] = pz + slot[2]!;
        // The joint turns in its rest frame.
        const { x, y, z, w } = rest.rotation;
        const cx: number = carry[3]! * x + carry[0]! * w + carry[1]! * z - carry[2]! * y;
        const cy: number = carry[3]! * y - carry[0]! * z + carry[1]! * w + carry[2]! * x;
        const cz: number = carry[3]! * z + carry[0]! * y - carry[1]! * x + carry[2]! * w;
        const cw: number = carry[3]! * w - carry[0]! * x - carry[1]! * y - carry[2]! * z;
        carry[0] = cx; carry[1] = cy; carry[2] = cz; carry[3] = cw;
        const three: number = index * 3, four: number = index * 4;
        if (from < 0) shown.set(reference.subarray(four, four + 4), four);
        else if (ball) {
          const rx: number = change[from]! * RADIAN, ry: number = change[from + 1]! * RADIAN, rz: number = change[from + 2]! * RADIAN;
          exponential(rx, ry, rz, turn);
          product(turn, 0, reference, four, shown, four);
          for (let i: number = 0; i < 3; ++i) {
            leftColumn(rx, ry, rz, i, slot);
            rotate(carry, 0, slot[0]!, slot[1]!, slot[2]!, slot);
            axes.set(slot, (from + i) * 3);
          }
        } else {
          for (let i: number = 0; i < 3; ++i) angles[three + i] = entered[three + i]!;
          for (const [i, axis] of active.entries())
            angles[three + CLINICAL.indexOf(axis)]! += change[from + i]!;
          joint.compose(shown, four, angles[three]!, angles[three + 1]!, angles[three + 2]!);
          for (const [i, axis] of active.entries()) {
            const { x: dx, y: dy, z: dz } = joint.directions[axis];
            const place: number = joint.order.indexOf(axis);
            // The first turn moves nothing before it and the last turns about
            // an axis it leaves alone. Only the middle needs the first alone.
            if (place === 0) { slot[0] = dx; slot[1] = dy; slot[2] = dz; }
            else if (place === 2) rotate(shown, four, dx, dy, dz, slot);
            else {
              const first: AutoMovieClinicalAxis = joint.order[0];
              joint.compose(turn, 0, first === "flexion" ? angles[three]! : null,
                first === "abduction" ? angles[three + 1]! : null, first === "twist" ? angles[three + 2]! : null);
              rotate(turn, 0, dx, dy, dz, slot);
            }
            rotate(carry, 0, slot[0]!, slot[1]!, slot[2]!, slot);
            axes.set(slot, (from + i) * 3);
          }
        }
        product(carry, 0, shown, four, world, at + 3);
      }
      moments.fill(0);
      for (const { index, share, centre } of masses) {
        rotate(world, index * 7 + 3, centre.x, centre.y, centre.z, slot);
        moments[index * 4]! += share;
        for (let i: number = 0; i < 3; ++i) moments[index * 4 + 1 + i]! += share * (world[index * 7 + i]! + slot[i]!);
      }
      for (let index: number = size - 1; index > 0; --index) {
        const { parent } = joints[index]!;
        if (parent >= 0) for (let i: number = 0; i < 4; ++i) moments[parent * 4 + i]! += moments[index * 4 + i]!;
      }
    }

    /** World axis and pivot of a turning variable. */
    function pivot(variable: number): number {
      return owner[variable]! < 0 ? -1 : owner[variable]! * 7;
    }
    function pointSlope(bone: Bone, point: Vector, along: Vector, scale: number, row: Float64Array, at: number): void {
      const chain: Int32Array = chains[indices.get(bone)!]!;
      row[at]! += scale * scales[0]! * along.x;
      row[at + 1]! += scale * scales[1]! * along.y;
      row[at + 2]! += scale * scales[2]! * along.z;
      for (let i: number = 3; i < chain.length; ++i) {
        const variable: number = chain[i]!;
        const from: number = pivot(variable);
        const x: number = point.x - (from < 0 ? base[0]! + change[0]! : world[from]!);
        const y: number = point.y - (from < 0 ? base[1]! + change[1]! : world[from + 1]!);
        const z: number = point.z - (from < 0 ? base[2]! + change[2]! : world[from + 2]!);
        row[at + variable]! += scale * scales[variable]! * RADIAN * (
          axes[variable * 3]! * (y * along.z - z * along.y) +
          axes[variable * 3 + 1]! * (z * along.x - x * along.z) +
          axes[variable * 3 + 2]! * (x * along.y - y * along.x));
      }
    }
    function turnSlope(bone: Bone, about: Vector, scale: number, row: Float64Array, at: number): void {
      const chain: Int32Array = chains[indices.get(bone)!]!;
      for (let i: number = 3; i < chain.length; ++i) {
        const variable: number = chain[i]!;
        row[at + variable]! += scale * scales[variable]! * (axes[variable * 3]! * about.x +
          axes[variable * 3 + 1]! * about.y + axes[variable * 3 + 2]! * about.z);
      }
    }
    function centreSlope(along: Vector, scale: number, row: Float64Array, at: number): void {
      row[at]! += scale * scales[0]! * along.x;
      row[at + 1]! += scale * scales[1]! * along.y;
      row[at + 2]! += scale * scales[2]! * along.z;
      for (let variable: number = 3; variable < count; ++variable) {
        const from: number = pivot(variable);
        const four: number = from < 0 ? 0 : owner[variable]! * 4;
        const share: number = moments[four]!;
        const x: number = moments[four + 1]! - share * (from < 0 ? base[0]! + change[0]! : world[from]!);
        const y: number = moments[four + 2]! - share * (from < 0 ? base[1]! + change[1]! : world[from + 1]!);
        const z: number = moments[four + 3]! - share * (from < 0 ? base[2]! + change[2]! : world[from + 2]!);
        row[at + variable]! += scale * scales[variable]! * RADIAN * (
          axes[variable * 3]! * (y * along.z - z * along.y) +
          axes[variable * 3 + 1]! * (z * along.x - x * along.z) +
          axes[variable * 3 + 2]! * (x * along.y - y * along.x));
      }
    }

    /**
     * Add the second derivative of `dot(force, sum of the points carried)` between
     * the turns of a chain up to some of them.
     *
     * A turn about `a` moves a point at `r` from its pivot by `a x r`, and an
     * earlier turn about `b` carries that motion by `b x (a x r)`. Two turns of
     * one rotation vector have no order and take the mean of both.
     */
    function couple(chain: Int32Array, first: number, scale: number, matrix: Float64Array, at: number, stride: number): void {
      for (let j: number = first; j < chain.length; ++j) {
        const later: number = chain[j]!;
        for (let i: number = 3; i <= j; ++i) {
          const earlier: number = chain[i]!;
          let value: number = through(earlier, later);
          if (i !== j && vector[later]! >= 0 && vector[later] === vector[earlier]) value = (value + through(later, earlier)) / 2;
          value *= scale * scales[earlier]! * scales[later]! * RADIAN * RADIAN;
          matrix[at + earlier * stride + later]! += value;
          if (i !== j) matrix[at + later * stride + earlier]! += value;
        }
      }
    }
    /** What `dot(force, a x (b x r))` is of an earlier axis `a` and the sweep `b x r` of a later one. */
    function through(earlier: number, later: number): number {
      const i: number = earlier * 3, j: number = later * 3;
      return leans[i]! * sweeps[j]! + leans[i + 1]! * sweeps[j + 1]! + leans[i + 2]! * sweeps[j + 2]!;
    }
    /** Keep the sweep of a variable for the mass or point at an arm, and the force seen from its axis. */
    function lean(variable: number, x: number, y: number, z: number, force: Vector): void {
      const i: number = variable * 3;
      const ax: number = axes[i]!, ay: number = axes[i + 1]!, az: number = axes[i + 2]!;
      sweeps[i] = ay * z - az * y; sweeps[i + 1] = az * x - ax * z; sweeps[i + 2] = ax * y - ay * x;
      leans[i] = force.y * az - force.z * ay; leans[i + 1] = force.z * ax - force.x * az; leans[i + 2] = force.x * ay - force.y * ax;
    }
    function pointBend(bone: Bone, point: Vector, force: Vector, scale: number, matrix: Float64Array, at: number, stride: number): void {
      const chain: Int32Array = chains[indices.get(bone)!]!;
      for (let i: number = 3; i < chain.length; ++i) {
        const from: number = pivot(chain[i]!);
        lean(chain[i]!, point.x - (from < 0 ? base[0]! + change[0]! : world[from]!),
          point.y - (from < 0 ? base[1]! + change[1]! : world[from + 1]!),
          point.z - (from < 0 ? base[2]! + change[2]! : world[from + 2]!), force);
      }
      couple(chain, 3, scale, matrix, at, stride);
    }
    function centreBend(force: Vector, scale: number, matrix: Float64Array, at: number, stride: number): void {
      for (let variable: number = 3; variable < count; ++variable) {
        const from: number = pivot(variable);
        const four: number = from < 0 ? 0 : owner[variable]! * 4;
        const share: number = moments[four]!;
        lean(variable, moments[four + 1]! - share * (from < 0 ? base[0]! + change[0]! : world[from]!),
          moments[four + 2]! - share * (from < 0 ? base[1]! + change[1]! : world[from + 1]!),
          moments[four + 3]! - share * (from < 0 ? base[2]! + change[2]! : world[from + 2]!), force);
      }
      couple(ROOT_CHAIN, 3, scale, matrix, at, stride);
      for (const { index, ball, active } of movable)
        couple(chains[index]!, chains[index]!.length - (ball ? 3 : active.length), scale, matrix, at, stride);
    }
    function turnBend(bone: Bone, about: Vector, scale: number, matrix: Float64Array, at: number, stride: number): void {
      // Two turns make the vector of their sum and half of the first axis times the second one.
      const chain: Int32Array = chains[indices.get(bone)!]!;
      for (let j: number = 4; j < chain.length; ++j) {
        const later: number = chain[j]!;
        const x: number = axes[later * 3]!, y: number = axes[later * 3 + 1]!, z: number = axes[later * 3 + 2]!;
        // The axis of the later turn times the direction asked about.
        const lx: number = y * about.z - z * about.y, ly: number = z * about.x - x * about.z, lz: number = x * about.y - y * about.x;
        for (let i: number = 3; i < j; ++i) {
          const earlier: number = chain[i]!;
          if (vector[later]! >= 0 && vector[later] === vector[earlier]) continue;
          const value: number = scale * scales[earlier]! * scales[later]! * RADIAN / 2 *
            (axes[earlier * 3]! * lx + axes[earlier * 3 + 1]! * ly + axes[earlier * 3 + 2]! * lz);
          matrix[at + earlier * stride + later]! += value;
          matrix[at + later * stride + earlier]! += value;
        }
      }
    }

    function read(joint: IJoint) {
      const four: number = joint.index * 4;
      return joint.gate!.read({ x: shown[four]!, y: shown[four + 1]!, z: shown[four + 2]!, w: shown[four + 3]! });
    }
    function range(scale: number, values: Float64Array, at: number): void {
      for (const joint of movable) {
        const { index, active, constraint, swing, gate } = joint;
        let place: number = at + joint.limit;
        if (gate) {
          const { twist } = constraint!.swingTwist!;
          const reading = read(joint);
          const turned: number = gate.alias(reading.twist);
          values[place++] = scale * (reading.swing - gate.radius(reading.azimuth));
          values[place++] = scale * (twist.min - turned);
          values[place] = scale * (turned - twist.max);
          continue;
        }
        const flexion: number = angles[index * 3] ?? 0, abduction: number = angles[index * 3 + 1] ?? 0;
        for (const axis of active) {
          const angle: number = angles[index * 3 + CLINICAL.indexOf(axis)]!;
          values[place++] = scale * (constraint![axis]!.min - angle);
          values[place++] = scale * (angle - ceiling(constraint!, axis, flexion));
        }
        if (swing !== null) values[place] = scale * (cone(flexion, abduction) - swing);
      }
    }
    function rangeSlope(scale: number, rows: Float64Array, at: number, stride: number): void {
      for (const joint of movable) {
        const { index, active, constraint, gate, from } = joint;
        let row: number = at + joint.limit * stride;
        if (gate) {
          const { direction: d, swing, azimuth } = read(joint);
          const { long: u, e1, e2, sense } = gate;
          // A turn `w` carries `d` by `w x d`.
          const nx: number = u.y * d.z - u.z * d.y, ny: number = u.z * d.x - u.x * d.z, nz: number = u.x * d.y - u.y * d.x;
          const sine: number = Math.hypot(nx, ny, nz);
          const cosine: number = u.x * d.x + u.y * d.y + u.z * d.z;
          // The reach is linear between two rays.
          const ray: number = Math.floor(azimuth / RAY) * RAY;
          const rise: number = (gate.radius(ray + RAY) - gate.radius(ray)) / RAY;
          const a: number = d.x * e1.x + d.y * e1.y + d.z * e1.z, b: number = d.x * e2.x + d.y * e2.y + d.z * e2.z;
          const flat: number = a * a + b * b;
          for (let i: number = 0; i < 3; ++i) {
            // Read the variable's axis back in the joint's rest frame.
            leftColumn(change[from]! * RADIAN, change[from + 1]! * RADIAN, change[from + 2]! * RADIAN, i, slot);
            const wx: number = slot[0]!, wy: number = slot[1]!, wz: number = slot[2]!;
            const vx: number = wy * d.z - wz * d.y, vy: number = wz * d.x - wx * d.z, vz: number = wx * d.y - wy * d.x;
            const swung: number = sine === 0 ? 0 : (wx * nx + wy * ny + wz * nz) / sine;
            const around: number = flat === 0 ? 0 :
              (a * (vx * e2.x + vy * e2.y + vz * e2.z) - b * (vx * e1.x + vy * e1.y + vz * e1.z)) / flat;
            const twisted: number = sense * (wx * (u.x + d.x) + wy * (u.y + d.y) + wz * (u.z + d.z)) / (1 + cosine);
            const unit: number = scale * scales[from + i]!;
            rows[row + from + i] = unit * (swing === 0 ? 0 : swung - rise * around);
            rows[row + stride + from + i] = -unit * twisted;
            rows[row + 2 * stride + from + i] = unit * twisted;
          }
          continue;
        }
        const flexion: number = angles[index * 3] ?? 0, abduction: number = angles[index * 3 + 1] ?? 0;
        for (const [i, axis] of active.entries()) {
          const unit: number = scale * scales[from + i]!;
          rows[row + from + i] = -unit;
          row += stride;
          rows[row + from + i] = unit;
          if (axis !== "flexion" && active[0] === "flexion")
            rows[row + from] = -scale * scales[from]! * ceilingRate(constraint!, axis, flexion);
          row += stride;
        }
        if (joint.swing !== null) {
          const f: number = flexion * RADIAN / 2, e: number = abduction * RADIAN / 2;
          const inner: number = Math.cos(f) * Math.cos(e);
          const outer: number = Math.sqrt(1 - inner * inner);
          for (const [i, axis] of active.entries()) {
            const rate: number = outer === 0 ? 0 : axis === "flexion" ? Math.sin(f) * Math.cos(e) / outer
              : axis === "abduction" ? Math.cos(f) * Math.sin(e) / outer : 0;
            rows[row + from + i] = scale * scales[from + i]! * rate;
          }
        }
      }
    }

    function frame(bone: Bone): IAutoMovieRigidTransform {
      const at: number = indices.get(bone)! * 7;
      return { position: { x: world[at]!, y: world[at + 1]!, z: world[at + 2]! },
        rotation: { x: world[at + 3]!, y: world[at + 4]!, z: world[at + 5]!, w: world[at + 6]! } };
    }
    return {
      world, refer, toward, move, pointSlope, turnSlope, centreSlope, pointBend, turnBend, centreBend, range, rangeSlope, frame,
      point(bone, local) {
        const at: number = indices.get(bone)! * 7;
        rotate(world, at + 3, local.x, local.y, local.z, slot);
        return { x: world[at]! + slot[0]!, y: world[at + 1]! + slot[1]!, z: world[at + 2]! + slot[2]! };
      },
      centre: () => ({ x: moments[1]!, y: moments[2]!, z: moments[3]! }),
      joints: () => joints.map(({ bone, index, ball, from, decompose }) => {
        if (ball) {
          const four: number = index * 4;
          return { bone, ...decompose({ x: shown[four]!, y: shown[four + 1]!, z: shown[four + 2]!, w: shown[four + 3]! }) };
        }
        const list = from < 0 ? entered : angles;
        return { bone, flexion: list[index * 3]!, abduction: list[index * 3 + 1]!, twist: list[index * 3 + 2]! };
      }),
      root() {
        const rotation: Float64Array = new Float64Array(4);
        exponential(change[3]! * RADIAN, change[4]! * RADIAN, change[5]! * RADIAN, turn);
        product(turn, 0, base, 3, rotation, 0);
        return { position: { x: base[0]! + change[0]!, y: base[1]! + change[1]!, z: base[2]! + change[2]! },
          rotation: { x: rotation[0]!, y: rotation[1]!, z: rotation[2]!, w: rotation[3]! } };
      },
    };
  }
  return { count, bones: ordered.map(({ bone }) => bone), scales: Float64Array.from(scales), variables,
    turns: [3, ...movable.flatMap(({ ball, from }) => ball ? [from] : [])], ranges, open };
}

/** The ceiling of an axis, raised by flexion where the joint couples them. */
function ceiling(constraint: IAutoMovieJointConstraint, axis: AutoMovieClinicalAxis, flexion: number): number {
  const { max } = constraint[axis]!;
  const flexed = axis === "abduction" ? constraint.abductionFlexed : axis === "twist" ? constraint.twistFlexed : null;
  return flexed ? max + (flexed.max - max) * Math.min(1, Math.max(0, flexion / flexed.flexion)) : max;
}
function ceilingRate(constraint: IAutoMovieJointConstraint, axis: AutoMovieClinicalAxis, flexion: number): number {
  const flexed = axis === "abduction" ? constraint.abductionFlexed : axis === "twist" ? constraint.twistFlexed : null;
  return flexed && flexion > 0 && flexion < flexed.flexion
    ? (flexed.max - constraint[axis]!.max) / flexed.flexion : 0;
}
/** Degrees between a direction and its rest after two orthogonal turns. */
function cone(flexion: number, abduction: number): number {
  return 2 * Math.acos(Math.min(1, Math.cos(flexion * RADIAN / 2) * Math.cos(abduction * RADIAN / 2))) / RADIAN;
}

function rotate(q: Float64Array, at: number, x: number, y: number, z: number, out: Float64Array): void {
  const qx: number = q[at]!, qy: number = q[at + 1]!, qz: number = q[at + 2]!, qw: number = q[at + 3]!;
  const tx: number = 2 * (qy * z - qz * y), ty: number = 2 * (qz * x - qx * z), tz: number = 2 * (qx * y - qy * x);
  out[0] = x + qw * tx + qy * tz - qz * ty;
  out[1] = y + qw * ty + qz * tx - qx * tz;
  out[2] = z + qw * tz + qx * ty - qy * tx;
}
function product(a: Float64Array, i: number, b: Float64Array, j: number, out: Float64Array, k: number): void {
  const ax: number = a[i]!, ay: number = a[i + 1]!, az: number = a[i + 2]!, aw: number = a[i + 3]!;
  const bx: number = b[j]!, by: number = b[j + 1]!, bz: number = b[j + 2]!, bw: number = b[j + 3]!;
  out[k] = aw * bx + ax * bw + ay * bz - az * by;
  out[k + 1] = aw * by - ax * bz + ay * bw + az * bx;
  out[k + 2] = aw * bz + ax * by - ay * bx + az * bw;
  out[k + 3] = aw * bw - ax * bx - ay * by - az * bz;
}
/** The rotation of a rotation vector, radians. */
function exponential(x: number, y: number, z: number, out: Float64Array): void {
  const angle: number = Math.hypot(x, y, z);
  const scale: number = angle === 0 ? 0.5 : Math.sin(angle / 2) / angle;
  out[0] = x * scale; out[1] = y * scale; out[2] = z * scale; out[3] = Math.cos(angle / 2);
}
/** The rotation vector, in degrees, that turns `b` into `a` the short way. */
function logarithm(a: Float64Array, i: number, b: Float64Array, j: number, out: Float64Array, k: number): void {
  const turn: Float64Array = new Float64Array(4);
  product(a, i, Float64Array.of(-b[j]!, -b[j + 1]!, -b[j + 2]!, b[j + 3]!), 0, turn, 0);
  const sine: number = Math.hypot(turn[0]!, turn[1]!, turn[2]!);
  const angle: number = 2 * Math.atan2(sine, Math.abs(turn[3]!)) / RADIAN;
  const scale: number = sine === 0 ? 0 : (turn[3]! < 0 ? -angle : angle) / sine;
  out[k] = turn[0]! * scale; out[k + 1] = turn[1]! * scale; out[k + 2] = turn[2]! * scale;
}
/**
 * One column of the left Jacobian of a rotation vector: the turn in space that
 * its growth along one coordinate makes. Below the angle where the closed form
 * loses half its digits its own series is exact to rounding.
 */
function leftColumn(x: number, y: number, z: number, axis: number, out: Float64Array): void {
  const square: number = x * x + y * y + z * z;
  const angle: number = Math.sqrt(square);
  const small: boolean = angle < 1e-3;
  const first: number = small ? 0.5 - square / 24 : (1 - Math.cos(angle)) / square;
  const second: number = small ? 1 / 6 - square / 120 : (angle - Math.sin(angle)) / (square * angle);
  const ex: number = axis === 0 ? 1 : 0, ey: number = axis === 1 ? 1 : 0, ez: number = axis === 2 ? 1 : 0;
  const cx: number = y * ez - z * ey, cy: number = z * ex - x * ez, cz: number = x * ey - y * ex;
  out[0] = ex + first * cx + second * (y * cz - z * cy);
  out[1] = ey + first * cy + second * (z * cx - x * cz);
  out[2] = ez + first * cz + second * (x * cy - y * cx);
}
