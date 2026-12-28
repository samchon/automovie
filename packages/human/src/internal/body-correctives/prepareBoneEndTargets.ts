import {
  AutoMovieGeometryMath as M,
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
import { prepareHumanTargetShape } from "../skin-rig/prepareHumanTargetShape";
import { reflectHumanShape } from "../skin-rig/reflectHumanShape";
import type { IBoneEnd } from "./IBoneEnd";
import { isFullMirror } from "./isFullMirror";
import { isSagittalMirrorDir } from "./isSagittalMirrorDir";
import { isSagittalMirrorVec } from "./isSagittalMirrorVec";
import { mirrorBoneName } from "./mirrorBoneName";

/**
 * Show the blunt end of a bone where a hinge bends far enough to bare it.
 *
 * Two bones that meet in a hinge cover each other's ends while the limb is straight, so the
 * skin over the outside of the hinge is as narrow as what lies in front of it, such as a
 * kneecap. A bend slides the lower bone off, and the skin is then stretched over the end of the
 * upper one: a drum along the axis of the hinge, of the stated breadth and blunt to both
 * sides. One morph target for each hinge pushes the skin out onto that drum. It leaves skin
 * that already lies on the drum or outside it where it is.
 *
 * At each place along the limb the drum reaches as far to the open side as the skin there does,
 * so the bend keeps its outline from the side and only grows broader. It stands in the middle
 * of the breadth at the joint.
 *
 * @param skin The rest skin, metres, and the greatest error of a point that is allowed.
 * @param rest The resolved bones of the rest pose.
 * @param joints The axes and rest angles of the joints.
 * @param ends The bone ends to show.
 * @param shape The target reader of this rest surface.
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
  shape: ReturnType<typeof prepareHumanTargetShape> = prepareHumanTargetShape(
    skin,
  ),
  partners?: Int32Array,
  observe?: (bone: string) => void,
): IAutoMovieMeshMorphTarget[] {
  const { positions, normals }: typeof skin = skin;
  const least: number = leastHumanShift(skin.accuracy);
  const shift: Float64Array = new Float64Array(positions.length);
  const fullPartners: Int32Array | undefined = isFullMirror(partners) ? partners : undefined;
  const solved: Map<string, {
    readonly end: IBoneEnd;
    readonly joint: IAutoMovieVector3;
    readonly above: IAutoMovieVector3;
    readonly down: IAutoMovieVector3;
    readonly across: IAutoMovieVector3;
    readonly open: IAutoMovieVector3;
    readonly target: IAutoMovieMeshMorphTarget | null;
  }> = new Map();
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
    if (fullPartners !== undefined) {
      const mirror: string | undefined = mirrorBoneName(end.bone);
      const other = mirror === undefined ? undefined : solved.get(mirror);
      if (
        other !== undefined &&
        other.end.breadth === end.breadth &&
        other.end.square === end.square &&
        other.end.reach[0] === end.reach[0] &&
        other.end.reach[1] === end.reach[1] &&
        other.end.bared[0] === end.bared[0] &&
        other.end.bared[1] === end.bared[1] &&
        isSagittalMirrorVec(other.joint, joint) &&
        isSagittalMirrorVec(other.above, above.worldPosition) &&
        isSagittalMirrorVec(other.down, down) &&
        isSagittalMirrorVec(other.open, open) &&
        isSagittalMirrorDir(other.across, across)
      ) {
        if (other.target === null) return [];
        const reflected = reflectHumanShape(other.target, fullPartners);
        if (reflected !== undefined) {
          return [{
            name: `${end.bone}_boneEnd`,
            ...reflected,
            weight: {
              factors: [{
                coordinate: { of: end.bone, axis: "flexion" },
                curve: other.target.weight!.factors[0]!.curve,
              }],
            },
          }];
        }
      }
    }
    observe?.(end.bone);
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
      if (
        facing > 0 && Math.abs(along!) < NEAR * length && M.hypot(x!, z!) < NEAR * length
      )
        near.push({ v, along: along!, x: x!, z: z! });
    }
    const level: ISample[] = near.filter(({ along }) => Math.abs(along) < LEVEL * length);
    if (level.length === 0) {
      if (fullPartners !== undefined) solved.set(end.bone, { end, joint, above: above.worldPosition, down, across, open, target: null });
      return [];
    }
    const xs: number[] = level.map(({ x }) => x);
    const [low, high]: number[] = [Math.min(...xs), Math.max(...xs)];
    const middle: number = (low! + high!) / 2;
    const half: number = end.breadth / 2;

    // How far the skin reaches to the open side at places along the limb, one level apart.
    const step: number = LEVEL * length;
    const rows: number[] = new Array<number>(2 * ROWS + 1).fill(0);
    for (const { along, z } of near) {
      const row: number = Math.round(along / step) + ROWS;
      rows[row] = Math.max(rows[row]!, z);
    }
    const depths: readonly number[] = rows.map((own, i) =>
      own / 2 + ((rows[i - 1] ?? own) + (rows[i + 1] ?? own)) / 4);
    const depthAt = (along: number): number => {
      const place: number = along / step + ROWS;
      const row: number = Math.min(2 * ROWS - 1, Math.floor(place));
      return depths[row]! + (place - row) * (depths[row + 1]! - depths[row]!);
    };

    const moved: number[] = [];
    for (const { v, along, x: own, z } of near) {
      const x: number = own - middle;
      const from: number = M.hypot(x, z);
      const depth: number = depthAt(along);
      if (z <= 0 || depth <= 0) continue;
      // The place on the drum in the direction of this one.
      const share: number = M.pow(
        M.pow(Math.abs(x) / half, end.square) + M.pow(z / depth, end.square),
        1 / end.square,
      );
      const gap: number = from / share - from;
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
    if (moved.length === 0) {
      if (fullPartners !== undefined) solved.set(end.bone, { end, joint, above: above.worldPosition, down, across, open, target: null });
      return [];
    }
    const stored: ReturnType<typeof shape> = shape(shift, moved);
    for (const v of moved) shift.fill(0, 3 * v, 3 * v + 3);
    const target: IAutoMovieMeshMorphTarget = {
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
    };
    if (fullPartners !== undefined) solved.set(end.bone, { end, joint, above: above.worldPosition, down, across, open, target });
    return [target];
  });
}

/** Share of the bone above within which its limb's skin is read around the joint. */
const NEAR: number = 0.25;

/** The same share along the limb that counts as the level of the joint. */
const LEVEL: number = 0.03;

/** Levels to each side of the joint, enough for `NEAR`. */
const ROWS: number = Math.ceil(NEAR / LEVEL) + 1;

/** Share of half the breadth over which the push sets in. Own. */
const SOFT: number = 0.05;

/** Sine of the direction from the hinge's plane from which the push is whole. Own. */
const SIDE: number = 0.6;

/** A vertex around a hinge: along the limb, across it and towards the open side. */
interface ISample {
  readonly v: number;
  readonly along: number;
  readonly x: number;
  readonly z: number;
}
