import {
  AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMeshMorphTarget,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { DEFAULT_JOINT_AXES } from "../humanoid-rom/DEFAULT_JOINT_AXES";
import type { IHumanJointAxes } from "../humanoid-rom/IHumanJointAxes";
import type { IHumanRestAngles } from "../humanoid-rom/IHumanRestAngles";
import { rampBetween } from "../muscle-bellies/rampBetween";
import { leastHumanShift } from "../skin-rig/leastHumanShift";
import type { IBoneEnd } from "./IBoneEnd";

/**
 * Show the blunt end of a bone where a hinge bends far enough to bare it.
 *
 * Two bones that meet in a hinge cover each other's ends while the limb is straight, so the
 * skin over the outside of the hinge is as narrow as what lies in front of it, such as a
 * kneecap. A bend slides the lower bone off, and the skin is then stretched over the end of the
 * upper one: a drum along the axis of the hinge, of the stated breadth and rounded at both
 * rims. One morph target for each hinge pushes the skin out onto that drum. It leaves skin
 * that already lies on the drum or outside it where it is.
 *
 * The drum reaches as far to the open side as the skin at the joint does, and stands in the
 * middle of its breadth.
 *
 * @param skin The rest skin, metres, and the greatest error of a point that is allowed.
 * @param rest The resolved bones of the rest pose.
 * @param joints The axes and rest angles of the joints.
 * @param ends The bone ends to show.
 * @returns One target for each end, none where no skin lies around the joint.
 */
export function prepareBoneEndTargets(
  skin: {
    readonly positions: ArrayLike<number>;
    readonly normals: ArrayLike<number>;
    readonly indices: ArrayLike<number>;
    readonly accuracy: number;
  },
  rest: readonly IAutoMovieResolvedBone[],
  joints: {
    readonly axes: Readonly<Partial<Record<string, IHumanJointAxes>>>;
    readonly rests: Readonly<Partial<Record<string, IHumanRestAngles>>>;
  },
  ends: readonly IBoneEnd[],
): IAutoMovieMeshMorphTarget[] {
  const { positions, normals }: typeof skin = skin;
  const least: number = leastHumanShift(skin.accuracy);
  const shift: Float64Array = new Float64Array(positions.length);
  let shape:
    | ReturnType<typeof AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape>
    | undefined;
  return ends.flatMap((end: IBoneEnd): IAutoMovieMeshMorphTarget[] => {
    const bone: IAutoMovieResolvedBone | undefined = rest.find((one) => one.bone === end.bone);
    const above: IAutoMovieResolvedBone | undefined = rest.find((one) => one.bone === bone?.parent);
    if (bone === undefined || above === undefined) return [];
    const joint: IAutoMovieVector3 = bone.worldPosition;
    const axes: IHumanJointAxes = joints.axes[end.bone] ?? DEFAULT_JOINT_AXES;
    const across: IAutoMovieVector3 = V.normalize(Q.rotateVector(bone.worldRotation, axes.flexion));
    const twist: IAutoMovieVector3 = V.normalize(Q.rotateVector(bone.worldRotation, axes.twist));
    const down: IAutoMovieVector3 =
      V.dot(twist, V.subtract(joint, above.worldPosition)) < 0 ? V.scale(twist, -1) : twist;
    // The side that opens as the hinge flexes.
    const open: IAutoMovieVector3 = V.scale(
      V.cross(across, down),
      -(joints.rests[end.bone]?.flexion?.sign ?? 1),
    );
    const length: number = V.distance(joint, above.worldPosition);

    // The skin around the joint: along the limb, across it and towards the open side. The skin of
    // a limb beside this one faces the joint and does not count.
    const near: ISample[] = [];
    for (let v: number = 0; v < positions.length / 3; ++v) {
      const way: IAutoMovieVector3 = {
        x: positions[3 * v]! - joint.x,
        y: positions[3 * v + 1]! - joint.y,
        z: positions[3 * v + 2]! - joint.z,
      };
      const [along, x, z]: number[] = [V.dot(way, down), V.dot(way, across), V.dot(way, open)];
      const facing: number =
        normals[3 * v]! * way.x + normals[3 * v + 1]! * way.y + normals[3 * v + 2]! * way.z;
      if (facing > 0 && Math.abs(along!) < NEAR * length && Math.hypot(x!, z!) < NEAR * length)
        near.push({ v, along: along!, x: x!, z: z! });
    }
    const level: ISample[] = near.filter(({ along }) => Math.abs(along) < LEVEL * length);
    if (level.length === 0) return [];
    const xs: number[] = level.map(({ x }) => x);
    const [low, high]: number[] = [Math.min(...xs), Math.max(...xs)];
    const middle: number = (low! + high!) / 2;
    const half: number = end.breadth / 2;
    const depth: number = Math.max(...level.map(({ z }) => z));
    if (!(half > 0 && depth > 0)) return [];

    const rim: number = Math.min(end.rim * half, depth);
    const moved: number[] = [];
    for (const { v, along, x: own, z } of near) {
      const x: number = own - middle;
      const from: number = Math.hypot(x, z);
      if (z <= 0 || from === 0) continue;
      const gap: number = drumAt(x / from, z / from, half, depth, rim) - from;
      if (gap <= 0) continue;
      // It sets in without a crease where the skin meets the drum.
      const push: number =
        (gap * gap) / (gap + SOFT * half) *
        rampBetween(0, SIDE, z / from) *
        rampBetween(end.reach[1] * half, end.reach[0] * half, Math.abs(along));
      if (push < least) continue;
      moved.push(v);
      const out: IAutoMovieVector3 = V.add(
        V.scale(across, (push * x) / from),
        V.scale(open, (push * z) / from),
      );
      shift[3 * v] = out.x;
      shift[3 * v + 1] = out.y;
      shift[3 * v + 2] = out.z;
    }
    if (moved.length === 0) return [];
    shape ??= AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape(skin);
    const stored: ReturnType<typeof shape> = shape(shift, moved);
    for (const v of moved) shift.fill(0, 3 * v, 3 * v + 3);
    return [{
      name: `${end.bone}_boneEnd`,
      ...stored,
      weight: {
        factors: [{
          coordinate: { of: end.bone, axis: "flexion" },
          curve: {
            points: [
              { source: end.bared[0], output: 0 },
              { source: end.bared[1], output: 1 },
            ],
          },
        }],
      },
    }];
  });
}

/**
 * How far the drum's surface lies from the hinge along a unit direction: a rectangle of half
 * the breadth to both sides and the depth ahead, whose two corners are rounded by the rim.
 */
function drumAt(x: number, z: number, half: number, depth: number, rim: number): number {
  const side: number = Math.abs(x);
  const flat: number = Math.min(side > 0 ? half / side : Infinity, z > 0 ? depth / z : Infinity);
  const [cx, cz]: readonly [number, number] = [half - rim, depth - rim];
  if (flat * side <= cx || flat * z <= cz) return flat;
  // Where the ray leaves the circle round the corner.
  const along: number = side * cx + z * cz;
  return along + Math.sqrt(Math.max(0, along * along - (cx * cx + cz * cz - rim * rim)));
}

/** Share of the bone above within which its limb's skin is read around the joint. */
const NEAR: number = 0.25;

/** The same share along the limb that counts as the level of the joint. */
const LEVEL: number = 0.03;

/** Share of half the breadth over which the push sets in. Own. */
const SOFT: number = 0.05;

/** Sine of the direction from the hinge's plane from which the push is whole. Own. */
const SIDE: number = 0.35;

/** A vertex around a hinge: along the limb, across it and towards the open side. */
interface ISample {
  readonly v: number;
  readonly along: number;
  readonly x: number;
  readonly z: number;
}
