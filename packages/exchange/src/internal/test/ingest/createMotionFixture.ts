import { AutoMovieGeometryQuaternion as Quaternion } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One glTF node with its local rest. */
export interface IMotionFixtureNode {
  name: string;
  translation: [number, number, number];
  rotation: [number, number, number, number];
  children: number[];
}

/** One glTF animation channel with its sampler data. */
export interface IMotionFixtureTrack {
  node: number;
  path: "translation" | "rotation" | "scale" | "weights";
  times: number[];
  values: number[];
  interpolation?: "LINEAR" | "STEP" | "CUBICSPLINE";
}

/** A rig, its animation and the node of each bone. */
export interface IMotionFixture {
  nodes: IMotionFixtureNode[];
  tracks: IMotionFixtureTrack[];
  bones: Map<AutoMovieHumanoidBone, number>;
}

/** How a rig is authored. None of it changes the posture it shows. */
export interface IMotionFixtureOptions {
  /** World rest rotation of a bone's node; identity when absent. */
  axes?: (bone: AutoMovieHumanoidBone) => IAutoMovieQuaternion;

  /** World rotation of a static node inserted halfway above a bone. */
  helpers?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieQuaternion>>;
}

/** Bones in parent-first order with world offsets in metres, in a T-pose. */
export const MOTION_FIXTURE_BONES: readonly (readonly [
  AutoMovieHumanoidBone,
  AutoMovieHumanoidBone | null,
  readonly [number, number, number],
])[] = [
  ["hips", null, [0, 1, 0]],
  ["spine", "hips", [0, 0.1, 0]],
  ["chest", "spine", [0, 0.15, 0]],
  ["neck", "chest", [0, 0.25, 0]],
  ["head", "neck", [0, 0.1, 0.02]],
  ["leftUpperArm", "chest", [0.2, 0.2, 0]],
  ["leftLowerArm", "leftUpperArm", [0.25, 0, 0]],
  ["leftHand", "leftLowerArm", [0.25, 0, 0]],
  ["rightUpperArm", "chest", [-0.2, 0.2, 0]],
  ["rightLowerArm", "rightUpperArm", [-0.25, 0, 0]],
  ["rightHand", "rightLowerArm", [-0.25, 0, 0]],
  ["leftUpperLeg", "hips", [0.1, -0.05, 0]],
  ["leftLowerLeg", "leftUpperLeg", [0, -0.45, 0]],
  ["leftFoot", "leftLowerLeg", [0, -0.45, 0]],
  ["rightUpperLeg", "hips", [-0.1, -0.05, 0]],
  ["rightLowerLeg", "rightUpperLeg", [0, -0.45, 0]],
  ["rightFoot", "rightLowerLeg", [0, -0.45, 0]],
];

export const MOTION_FIXTURE_TIMES: readonly number[] = [0, 0.5, 1];

/** Degrees at each time about one world axis, by bone. */
export const MOTION_FIXTURE_TURNS: Partial<
  Record<
    AutoMovieHumanoidBone,
    readonly ["x" | "y" | "z", readonly [number, number, number]]
  >
> = {
  spine: ["x", [0, 12, 5]],
  chest: ["y", [0, -15, 10]],
  head: ["y", [0, 25, -20]],
  leftUpperArm: ["z", [-70, -40, -75]],
  leftLowerArm: ["y", [0, -35, -10]],
  rightUpperArm: ["z", [70, 60, 20]],
  leftUpperLeg: ["x", [0, -30, 10]],
  leftLowerLeg: ["x", [5, 45, 10]],
  rightUpperLeg: ["x", [0, 15, -20]],
};

/** World hips positions at each time, in metres. */
export const MOTION_FIXTURE_HIPS: readonly (readonly [
  number,
  number,
  number,
])[] = [
  [0, 1, 0],
  [0.05, 0.95, 0.3],
  [0, 1, 0.6],
];

/**
 * A bone's rotation about world axes relative to its parent, at a fraction of
 * the way from one key to the next.
 */
export function motionFixtureTurn(
  bone: AutoMovieHumanoidBone,
  key: number,
  fraction: number = 0,
): IAutoMovieQuaternion {
  const turn: (typeof MOTION_FIXTURE_TURNS)[AutoMovieHumanoidBone] =
    MOTION_FIXTURE_TURNS[bone];
  if (turn === undefined) return Quaternion.identity();
  const from: number = turn[1][key]!;
  const to: number = turn[1][key + 1] ?? from;
  return Quaternion.prepareAxisAngle({
    x: turn[0] === "x" ? 1 : 0,
    y: turn[0] === "y" ? 1 : 0,
    z: turn[0] === "z" ? 1 : 0,
  })(from + (to - from) * fraction);
}

/**
 * Authors one performance on a rig with any local axes.
 *
 * With `P` and `W` the world rest rotations of a node's parent and itself, the
 * rest is `P^-1 W` and a world-axis turn `N` is stored as `P^-1 N W`.
 */
export function createMotionFixture({
  axes,
  helpers,
}: IMotionFixtureOptions = {}): IMotionFixture {
  const nodes: IMotionFixtureNode[] = [];
  const worlds: IAutoMovieQuaternion[] = [];
  const tracks: IMotionFixtureTrack[] = [];
  const bones: Map<AutoMovieHumanoidBone, number> = new Map();
  function add(
    name: string,
    parent: number | null,
    offset: IAutoMovieVector3,
    world: IAutoMovieQuaternion,
  ): number {
    const above: IAutoMovieQuaternion =
      parent === null
        ? Quaternion.identity()
        : Quaternion.inverse(worlds[parent]!);
    const at: IAutoMovieVector3 = Quaternion.rotateVector(above, offset);
    const { x, y, z, w }: IAutoMovieQuaternion = Quaternion.multiply(
      above,
      world,
    );
    nodes.push({
      name,
      translation: [at.x, at.y, at.z],
      rotation: [x, y, z, w],
      children: [],
    });
    worlds.push(world);
    const index: number = nodes.length - 1;
    if (parent !== null) nodes[parent]!.children.push(index);
    return index;
  }

  for (const [bone, parentBone, [x, y, z]] of MOTION_FIXTURE_BONES) {
    let parent: number | null =
      parentBone === null ? null : bones.get(parentBone)!;
    let offset: IAutoMovieVector3 = { x, y, z };
    const helper: IAutoMovieQuaternion | undefined = helpers?.[bone];
    if (helper !== undefined) {
      offset = { x: x / 2, y: y / 2, z: z / 2 };
      parent = add(`static ${nodes.length}`, parent, offset, helper);
    }
    const world: IAutoMovieQuaternion = axes?.(bone) ?? Quaternion.identity();
    const node: number = add(bone, parent, offset, world);
    bones.set(bone, node);
    const above: IAutoMovieQuaternion =
      parent === null
        ? Quaternion.identity()
        : Quaternion.inverse(worlds[parent]!);
    tracks.push({
      node,
      path: "rotation",
      times: [...MOTION_FIXTURE_TIMES],
      values: MOTION_FIXTURE_TIMES.flatMap(
        (_time: number, key: number): number[] => {
          const local: IAutoMovieQuaternion = Quaternion.multiply(
            Quaternion.multiply(above, motionFixtureTurn(bone, key)),
            world,
          );
          return [local.x, local.y, local.z, local.w];
        },
      ),
    });
  }
  // The path is written in the frame of the static node above the hips, if any.
  const hips: number = bones.get("hips")!;
  const [hx, hy, hz]: readonly number[] =
    hips === 0 ? [0, 0, 0] : nodes[0]!.translation;
  const above: IAutoMovieQuaternion =
    hips === 0 ? Quaternion.identity() : Quaternion.inverse(worlds[0]!);
  tracks.push({
    node: hips,
    path: "translation",
    times: [...MOTION_FIXTURE_TIMES],
    values: MOTION_FIXTURE_HIPS.flatMap(
      ([x, y, z]: readonly [number, number, number]): number[] => {
        const at: IAutoMovieVector3 = Quaternion.rotateVector(above, {
          x: x - hx!,
          y: y - hy!,
          z: z - hz!,
        });
        return [at.x, at.y, at.z];
      },
    ),
  });
  return { nodes, tracks, bones };
}
