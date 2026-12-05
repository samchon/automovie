import { AutoMovieEngineText } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMoviePose,
} from "@automovie/interface";

import { mirroredJoint } from "../arm-trajectory/human-arm-mirror/mirroredJoint";
import { mirroredRoot } from "../arm-trajectory/human-arm-mirror/mirroredRoot";
import { opposite as humanArmMirrorOpposite } from "../arm-trajectory/human-arm-mirror/opposite";
import type { HumanLimbJointOrder as JointOrder } from "./HumanLimbJointOrder";
import type { IHumanLimbMirrorOrder } from "./IHumanLimbMirrorOrder";
import { prepareHumanLimbJointOrder } from "./prepareHumanLimbJointOrder";
import { sortHumanLimbJoints as sorted } from "./sortHumanLimbJoints";

/**
 * Prepare the order of a paired-arm problem against its mirror image, so a
 * problem and its image choose the same one of the two to solve.
 *
 * The problems are ordered by their root, then their joints in name order by
 * name and the three angles, then the left goal, then the right goal. Values
 * order structurally, stopping at the first difference: absence before
 * `false`, `true`, numbers, strings, arrays and records; numbers by value;
 * strings by code units; arrays and records entry by entry, a record's
 * entries in key order with absent and function values left out, and a prefix
 * before what extends it. The order is 0 exactly when the problem equals its
 * image, and it reverses when the two are exchanged.
 *
 * The image's root is mirrored at once; its joints are mirrored once, only when
 * the roots agree or the image is read.
 *
 * @param bones The rig's own bones, when the binding gives one joint record
 *   each: their name order is ranked once. Every list is sorted when absent.
 * @returns The order of a pose and its goals against the pose's mirror image
 *   and the image's goals.
 */
export function prepareCompareHumanLimbMirror(
  bones?: readonly AutoMovieHumanoidBone[],
): (
  pose: IAutoMoviePose,
  goals: Readonly<Record<AutoMovieHumanSide, IAutoMovieHumanLimbGoal>>,
  reflected: Readonly<Record<AutoMovieHumanSide, IAutoMovieHumanLimbGoal>>,
) => IHumanLimbMirrorOrder {
  const originalOrder: JointOrder =
    bones === undefined ? sorted : prepareHumanLimbJointOrder(bones);
  const reflectedOrder: JointOrder =
    bones === undefined
      ? sorted
      : prepareHumanLimbJointOrder(
          bones.map((bone: AutoMovieHumanoidBone) => humanArmMirrorOpposite(bone)),
        );
  return (pose, goals, reflected): IHumanLimbMirrorOrder => {
    const root: IAutoMoviePose["root"] = mirroredRoot(pose.root);
    let joints: IAutoMovieJointPose[] | undefined;
    const imageJoints = (): IAutoMovieJointPose[] =>
      (joints ??= pose.joints.map(mirroredJoint));
    let image: IAutoMoviePose | undefined;
    let order: number = compareValue(pose.root, root);
    if (order === 0)
      order = compareJoints(originalOrder(pose.joints), reflectedOrder(imageJoints()));
    if (order === 0) order = compareValue(goals.left, reflected.left);
    if (order === 0) order = compareValue(goals.right, reflected.right);
    return {
      order,
      image: (): IAutoMoviePose =>
        (image ??= { ...pose, root, joints: imageJoints() }),
    };
  };
}

/** Joint lists entry by entry: the bone's name, then each angle, null first. */
function compareJoints(
  a: readonly IAutoMovieJointPose[],
  b: readonly IAutoMovieJointPose[],
): number {
  const count: number = Math.min(a.length, b.length);
  for (let i: number = 0; i < count; ++i) {
    const x: IAutoMovieJointPose = a[i]!;
    const y: IAutoMovieJointPose = b[i]!;
    const order: number =
      AutoMovieEngineText.compareCodeUnits(x.bone, y.bone) ||
      compareValue(x.flexion, y.flexion) ||
      compareValue(x.abduction, y.abduction) ||
      compareValue(x.twist, y.twist);
    if (order !== 0) return Math.sign(order);
  }
  return Math.sign(a.length - b.length);
}

/**
 * The kinds of a goal's values in their order. A goal is an open record of
 * plain data; an absent or function value is a gap, left out of a record and
 * read as null in an array.
 */
const ABSENT: number = 0;
const NULL: number = 1;
const BOOLEAN: number = 2;
const NUMBER: number = 3;
const STRING: number = 4;
const ARRAY: number = 5;
const RECORD: number = 6;

/** The kind of a value. */
function kind(value: unknown): number {
  if (value === undefined || typeof value === "function") return ABSENT;
  if (value === null) return NULL;
  if (typeof value === "boolean") return BOOLEAN;
  if (typeof value === "number") return NUMBER;
  if (typeof value === "string") return STRING;
  return Array.isArray(value) ? ARRAY : RECORD;
}

/** Two values in the structural order. */
function compareValue(a: unknown, b: unknown): number {
  const p: number = kind(a);
  const q: number = kind(b);
  if (p !== q) return p < q ? -1 : 1;
  if (p === BOOLEAN || p === NUMBER)
    return a === b ? 0 : (a as number) < (b as number) ? -1 : 1;
  if (p === STRING)
    return Math.sign(AutoMovieEngineText.compareCodeUnits(a as string, b as string));
  if (p === ARRAY) return compareArray(a as readonly unknown[], b as readonly unknown[]);
  if (p === RECORD)
    return compareRecord(
      a as Readonly<Record<string, unknown>>,
      b as Readonly<Record<string, unknown>>,
    );
  return 0;
}

/** Arrays element by element, a gap as null, a prefix first. */
function compareArray(a: readonly unknown[], b: readonly unknown[]): number {
  const count: number = Math.min(a.length, b.length);
  for (let i: number = 0; i < count; ++i) {
    const x: unknown = a[i];
    const y: unknown = b[i];
    const order: number = compareValue(
      kind(x) === ABSENT ? null : x,
      kind(y) === ABSENT ? null : y,
    );
    if (order !== 0) return order;
  }
  return Math.sign(a.length - b.length);
}

/** Records entry by entry in key order, gaps left out, a prefix first. */
function compareRecord(
  a: Readonly<Record<string, unknown>>,
  b: Readonly<Record<string, unknown>>,
): number {
  const x: readonly [string, unknown][] = entries(a);
  const y: readonly [string, unknown][] = entries(b);
  const count: number = Math.min(x.length, y.length);
  for (let i: number = 0; i < count; ++i) {
    const order: number =
      Math.sign(AutoMovieEngineText.compareCodeUnits(x[i]![0], y[i]![0])) ||
      compareValue(x[i]![1], y[i]![1]);
    if (order !== 0) return order;
  }
  return Math.sign(x.length - y.length);
}

/** A record's own entries in key order, each value read once, gaps left out. */
function entries(record: Readonly<Record<string, unknown>>): [string, unknown][] {
  const out: [string, unknown][] = [];
  for (const key of Object.keys(record)) {
    const value: unknown = record[key];
    if (kind(value) !== ABSENT) out.push([key, value]);
  }
  return out;
}
