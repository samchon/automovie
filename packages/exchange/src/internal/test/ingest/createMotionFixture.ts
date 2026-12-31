import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Authors one performance on a rig with any local axes.
 *
 * With `P` and `W` the world rest rotations of a node's parent and itself, the
 * rest is `P^-1 W` and a world-axis turn `N` is stored as `P^-1 N W`.
 */
export function createMotionFixture({
  axes,
  helpers,
}: createMotionFixture.IOptions = {}): createMotionFixture.IMotionFixture {
  const nodes: createMotionFixture.INode[] = [];
  const worlds: IAutoMovieQuaternion[] = [];
  const tracks: createMotionFixture.ITrack[] = [];
  const bones: Map<string, number> = new Map();
  function add(
    name: string,
    parent: number | null,
    offset: IAutoMovieVector3,
    world: IAutoMovieQuaternion,
  ): number {
    const above: IAutoMovieQuaternion =
      parent === null
        ? AutoMovieGeometryQuaternion.identity()
        : AutoMovieGeometryQuaternion.inverse(worlds[parent]!);
    const at: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(above, offset);
    const { x, y, z, w }: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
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

  for (const [bone, parentBone, [x, y, z]] of createMotionFixture.BONES) {
    let parent: number | null =
      parentBone === null ? null : bones.get(parentBone)!;
    let offset: IAutoMovieVector3 = { x, y, z };
    const helper: IAutoMovieQuaternion | undefined = helpers?.[bone];
    if (helper !== undefined) {
      offset = { x: x / 2, y: y / 2, z: z / 2 };
      parent = add(`static ${nodes.length}`, parent, offset, helper);
    }
    const world: IAutoMovieQuaternion = axes?.(bone) ?? AutoMovieGeometryQuaternion.identity();
    const node: number = add(bone, parent, offset, world);
    bones.set(bone, node);
    const above: IAutoMovieQuaternion =
      parent === null
        ? AutoMovieGeometryQuaternion.identity()
        : AutoMovieGeometryQuaternion.inverse(worlds[parent]!);
    tracks.push({
      node,
      path: "rotation",
      times: [...createMotionFixture.TIMES],
      values: createMotionFixture.TIMES.flatMap(
        (_time: number, key: number): number[] => {
          const local: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
            AutoMovieGeometryQuaternion.multiply(above, createMotionFixture.turn(bone, key)),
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
    hips === 0 ? AutoMovieGeometryQuaternion.identity() : AutoMovieGeometryQuaternion.inverse(worlds[0]!);
  tracks.push({
    node: hips,
    path: "translation",
    times: [...createMotionFixture.TIMES],
    values: createMotionFixture.HIPS.flatMap(
      ([x, y, z]: readonly [number, number, number]): number[] => {
        const at: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(above, {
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

export namespace createMotionFixture {
  /** One glTF node with its local rest. */
  export interface INode {
    name: string;
    translation: [number, number, number];
    rotation: [number, number, number, number];
    children: number[];
  }

  /** One glTF animation channel with its sampler data. */
  export interface ITrack {
    node: number;
    path: "translation" | "rotation" | "scale" | "weights";
    times: number[];
    values: number[];
    interpolation?: "LINEAR" | "STEP" | "CUBICSPLINE";
  }

  /** A rig, its animation and the node of each bone. */
  export interface IMotionFixture {
    nodes: INode[];
    tracks: ITrack[];
    bones: Map<string, number>;
  }

  /** How a rig is authored. None of it changes the posture it shows. */
  export interface IOptions {
    /** World rest rotation of a bone's node; identity when absent. */
    axes?: (bone: string) => IAutoMovieQuaternion;

    /** World rotation of a static node inserted halfway above a bone. */
    helpers?: Partial<Record<string, IAutoMovieQuaternion>>;
  }

  /** Bones in parent-first order with world offsets in metres, in a T-pose. */
  export const BONES: readonly (readonly [
    string,
    string | null,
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

  export const TIMES: readonly number[] = [0, 0.5, 1];

  /** Degrees at each time about one world axis, by bone. */
  export const TURNS: Partial<
    Record<
      string,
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
  export const HIPS: readonly (readonly [number, number, number])[] = [
    [0, 1, 0],
    [0.05, 0.95, 0.3],
    [0, 1, 0.6],
  ];

  /**
   * A bone's rotation about world axes relative to its parent, at a fraction of
   * the way from one key to the next.
   */
  export function turn(
    bone: string,
    key: number,
    fraction: number = 0,
  ): IAutoMovieQuaternion {
    const entry: (typeof TURNS)[string] = TURNS[bone];
    if (entry === undefined) return AutoMovieGeometryQuaternion.identity();
    const from: number = entry[1][key]!;
    const to: number = entry[1][key + 1] ?? from;
    return AutoMovieGeometryQuaternion.prepareAxisAngle({
      x: entry[0] === "x" ? 1 : 0,
      y: entry[0] === "y" ? 1 : 0,
      z: entry[0] === "z" ? 1 : 0,
    })(from + (to - from) * fraction);
  }
}
