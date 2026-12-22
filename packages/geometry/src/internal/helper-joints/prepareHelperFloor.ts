import type {
  AutoMovieSkinHelperBone,
  AutoMovieSkinJoint,
  IAutoMovieHelperBone,
  IAutoMovieHelperFloor,
  IAutoMovieHelperPose,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IJointComposer } from "../kinematics/joint-rotation/IJointComposer";
import { prepareJointToQuaternion } from "../pose-resolution/prepareJointToQuaternion";
import { DEG2RAD, identity, inverse, multiply, rotateVector } from "../rotation/quaternion";
import { RAD2DEG } from "../rotation/quaternion/RAD2DEG";
import { clampHelperAngle } from "./clampHelperAngle";
import { findLastHelperPose } from "./findLastHelperPose";

/**
 * Prepare the stop of a chain of helpers on a plane.
 *
 * From the first helper on, a joint that slid too low rises along the normal,
 * and a flexion that carries the next joint too low turns back to the angle at
 * which that joint comes to its clearance. The height of the next joint is
 * `A + B cos(flexion) + C sin(flexion)`, so the angle has a closed form.
 *
 * A skinned point blends several joints and can stay lower than they are. A
 * rise `d` of the first helper raises a point by `d` times the share `s` of the
 * helpers in it, so the greatest `deficit / s` over the points clears them all.
 * The remaining share rides the joint that carries the plane and stays at its
 * rest height, which is no deficit, so a small `s` never makes the rise large.
 *
 * Each step is continuous in the pose, and the rest pose is unchanged.
 *
 * @param helpers The skeleton's helpers, parents before children.
 * @param floor The plane, its chain and its points.
 * @returns The stop of a pose's helpers. It returns the array itself when
 *   nothing is too low, else a copy.
 * @reference pixiv three-vrm 52e0060 (MIT),
 *   `packages/three-vrm-springbone/src/VRMSpringBoneJoint.ts` `_collision` and
 *   `VRMSpringBoneColliderShapePlane.ts`: from the root on, each joint's far end
 *   leaves the plane by its radius and keeps its bone's length.
 */
export function prepareHelperFloor(
  helpers: readonly IAutoMovieHelperBone[],
  floor: IAutoMovieHelperFloor,
): (placed: IAutoMovieHelperPose[]) => IAutoMovieHelperPose[] {
  const { chain, end, points } = floor;
  const length: number = Math.hypot(floor.normal.x, floor.normal.y, floor.normal.z);
  const normal: IAutoMovieVector3 = scale(floor.normal, 1 / length);

  // The joint that carries the plane has slot 0. Its frame is the frame of
  // every vector here.
  const slots: Map<AutoMovieSkinJoint, number> = new Map();
  const governed: IGoverned[] = [];
  const first: AutoMovieSkinHelperBone = chain[0]!.bone;
  for (const helper of helpers) {
    if (helper.bone === first) slots.set(helper.parent, 0);
    else if (!slots.has(helper.parent) || slots.get(helper.parent) === 0) continue;
    governed.push({ helper, parent: slots.get(helper.parent)!, compose: prepareJointToQuaternion(helper.axes) });
    slots.set(helper.bone, governed.length);
  }
  const heights: Float64Array = new Float64Array(governed.length + 1);
  const ups: IAutoMovieVector3[] = [normal, ...governed.map((): IAutoMovieVector3 => normal)];
  const frames: IFrame[] = [{ position: { x: 0, y: 0, z: 0 }, rotation: identity() }];

  /** Frame of a helper on its parent's, with its height and normal. */
  function place(slot: number, turn: IAutoMovieQuaternion | null, slide: IAutoMovieVector3 | null): void {
    const { helper, parent }: IGoverned = governed[slot - 1]!;
    const { position, rotation }: IFrame = frames[parent]!;
    const rest: IAutoMovieQuaternion = multiply(rotation, helper.rest.rotation);
    const frame: IFrame = {
      position: add(position, rotateVector(rotation, slide === null
        ? helper.rest.translation
        : add(helper.rest.translation, slide))),
      rotation: turn === null ? rest : multiply(rest, turn),
    };
    frames[slot] = frame;
    heights[slot] = dot(normal, frame.position) - floor.offset;
    ups[slot] = rotateVector(inverse(frame.rotation), normal);
  }
  heights[0] = -floor.offset;
  for (let slot = 1; slot <= governed.length; ++slot) place(slot, null, null);

  // A height is read from a joint's own frame and from its parent's. The lower
  // reading at rest bounds the clearance, so rounding never moves a resting joint.
  const links: readonly ILink[] = chain.map(({ bone, clearance }): ILink => {
    const slot: number = slots.get(bone)!;
    const { helper, parent }: IGoverned = governed[slot - 1]!;
    return {
      slot,
      clearance: Math.min(clearance, heights[slot]!, heights[parent]! + dot(ups[parent]!, helper.rest.translation)),
    };
  });
  const last: number = links.at(-1)!.slot;
  const tail: IAutoMovieVector3 = rotateVector(
    inverse(frames[last]!.rotation), subtract(end.position, frames[last]!.position),
  );
  const tailClearance: number = Math.min(end.clearance, heights[last]! + dot(ups[last]!, tail));

  // Each influence keeps the point's place in the joint's frame and its weight.
  const starts: Int32Array = new Int32Array(points.length + 1);
  points.forEach(({ joints }, i): void => { starts[i + 1] = starts[i]! + joints.length; });
  const carriers: Int32Array = new Int32Array(starts[points.length]!);
  const arms: Float64Array = new Float64Array(4 * carriers.length);
  const limits: Float64Array = new Float64Array(points.length);
  const shares: Float64Array = new Float64Array(points.length);
  points.forEach(({ position, joints, weights }, i): void => {
    joints.forEach((joint, k): void => {
      const slot: number = slots.get(joint)!;
      const at: number = starts[i]! + k;
      const { x, y, z } = rotateVector(inverse(frames[slot]!.rotation), subtract(position, frames[slot]!.position));
      carriers[at] = slot;
      arms.set([x, y, z, weights[k]!], 4 * at);
      if (slot !== 0) shares[i] = shares[i]! + weights[k]!;
    });
    limits[i] = Math.min(0, read(i));
  });

  /** Height of a skinned point over the plane. */
  function read(point: number): number {
    let height: number = 0;
    for (let at = starts[point]!; at < starts[point + 1]!; ++at) {
      const slot: number = carriers[at]!;
      const up: IAutoMovieVector3 = ups[slot]!;
      height += arms[4 * at + 3]! *
        (heights[slot]! + up.x * arms[4 * at]! + up.y * arms[4 * at + 1]! + up.z * arms[4 * at + 2]!);
    }
    return height;
  }

  return (placed: IAutoMovieHelperPose[]): IAutoMovieHelperPose[] => {
    const poses: (IAutoMovieHelperPose | undefined)[] = governed.map(
      ({ helper }): IAutoMovieHelperPose | undefined => placed[findLastHelperPose(placed, helper.bone)],
    );
    if (poses.every((pose) => pose === undefined)) return placed;
    const changed: Set<number> = new Set();
    function change(slot: number, edit: Partial<IAutoMovieHelperPose>): void {
      poses[slot - 1] = {
        bone: governed[slot - 1]!.helper.bone, flexion: null, abduction: null, twist: null,
        ...poses[slot - 1], ...edit,
      };
      changed.add(slot);
    }
    /** Slide a helper along the normal. */
    function raise(slot: number, rise: number): void {
      const along: IAutoMovieVector3 = scale(ups[governed[slot - 1]!.parent]!, rise);
      change(slot, { translation: add(poses[slot - 1]?.translation ?? ZERO, along) });
    }
    function settle(slot: number): void {
      const pose: IAutoMovieHelperPose | undefined = poses[slot - 1];
      place(slot, pose === undefined ? null : governed[slot - 1]!.compose(pose), pose?.translation ?? null);
    }

    links.forEach(({ slot, clearance }, i): void => {
      settle(slot);
      if (heights[slot]! < clearance) {
        raise(slot, clearance - heights[slot]!);
        settle(slot);
      }
      const { helper, parent, compose }: IGoverned = governed[slot - 1]!;
      const next: ILink | undefined = links[i + 1];
      const need: number = next === undefined ? tailClearance : next.clearance;
      const arm: IAutoMovieVector3 = next === undefined
        ? tail
        : add(governed[next.slot - 1]!.helper.rest.translation, poses[next.slot - 1]?.translation ?? ZERO);
      if (heights[slot]! + dot(ups[slot]!, arm) >= need) return;
      const pose: IAutoMovieHelperPose = poses[slot - 1] ?? { bone: helper.bone, flexion: null, abduction: null, twist: null };
      // Three angles give the constant, the cosine and the sine term, whatever
      // the order in which the helper composes its axes.
      const up: IAutoMovieVector3 = rotateVector(inverse(multiply(frames[parent]!.rotation, helper.rest.rotation)), normal);
      const [level, quarter, back] = [0, 90, 180].map((flexion): number =>
        dot(up, rotateVector(compose({ ...pose, flexion }), arm))) as [number, number, number];
      const middle: number = (level + back) / 2;
      const cosine: number = (level - back) / 2;
      const sine: number = quarter - middle;
      const reach: number = Math.hypot(cosine, sine);
      if (reach === 0) return;
      // Of the two angles at the clearance, take the one nearer to the pose.
      const peak: number = Math.atan2(sine, cosine);
      const half: number = Math.acos(Math.min(1, (need - heights[slot]! - middle) / reach));
      const flexion: number = (pose.flexion ?? 0) * DEG2RAD;
      const away: number = flexion - peak - 2 * Math.PI * Math.round((flexion - peak) / (2 * Math.PI));
      const stopped: number = flexion - away + (away < 0 ? -half : half);
      change(slot, { flexion: clampHelperAngle(stopped * RAD2DEG, helper.constraint.flexion) });
      settle(slot);
    });

    for (let slot = 1; slot <= governed.length; ++slot) settle(slot);
    let rise: number = 0;
    for (let i = 0; i < points.length; ++i)
      if (shares[i] !== 0) rise = Math.max(rise, (limits[i]! - read(i)) / shares[i]!);
    if (rise > 0) raise(links[0]!.slot, rise);
    if (changed.size === 0) return placed;
    const stopped: IAutoMovieHelperPose[] = [...placed];
    for (const slot of changed) {
      const pose: IAutoMovieHelperPose = poses[slot - 1]!;
      const at: number = findLastHelperPose(stopped, pose.bone);
      if (at < 0) stopped.push(pose);
      else stopped[at] = pose;
    }
    return stopped;
  };
}

interface IGoverned {
  readonly helper: IAutoMovieHelperBone;
  readonly parent: number;
  readonly compose: IJointComposer;
}

interface IFrame {
  readonly position: IAutoMovieVector3;
  readonly rotation: IAutoMovieQuaternion;
}

interface ILink {
  readonly slot: number;
  readonly clearance: number;
}

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

function add(a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

function subtract(a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function scale(v: IAutoMovieVector3, factor: number): IAutoMovieVector3 {
  return { x: v.x * factor, y: v.y * factor, z: v.z * factor };
}

function dot(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}
