import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryMath as MathOps,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryJointRomOperations as Rom,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom } from "@automovie/human";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone as Bone,
  IAutoMovieAngleRange,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieSkeleton,
} from "@automovie/interface";

/**
 * Prepare smooth signed ROM inequalities matching `Rom.prepareScanJointRom`
 * for an articulated arm chain (`upper`, `lower`, `hand`), scaled to metres
 * by the arm lever.
 *
 * Ball joints gated by `swingTwist` emit their exact signed elliptical swing
 * and twist cone margins instead of the unused rectangular axis box, while
 * three-angle joints emit signed clinical axis margins (and optional `swingDeg`).
 */
export function prepareArmRomInequalities(
  skeleton: IAutoMovieSkeleton,
  side: AutoMovieHumanSide,
  lever: number,
): IArmRomInequalityEvaluator {
  const chain: readonly Bone[] = [
    `${side}UpperArm`,
    `${side}LowerArm`,
    `${side}Hand`,
  ];
  const entries: BoneEntry[] = [];
  let count = 0;

  for (const bone of chain) {
    const item = skeleton.bones.find((b) => b.bone === bone);
    const constraint = item?.constraint ??
      AutoMovieHumanDefaultHumanoidRom[bone];
    const range = constraint?.swingTwist !== undefined && constraint.swingTwist !== null
      ? Rom.gatedRange(bone, constraint, undefined)
      : undefined;
    if (item && constraint?.swingTwist && range !== undefined) {
      const twist = constraint.swingTwist.twist;
      const center = (twist.min + twist.max) / 2;
      entries.push({
        kind: "swingTwist",
        boneIndex: Index[bone],
        parentIndex: item.parent === null ? -1 : Index[item.parent],
        undoRest: Q.inverse(item.rest.rotation),
        read: K.prepareReadSwingTwist(range),
        radius: K.prepareSwingTwistRadius(range),
        twist,
        alias: (angle: number) => center + MathOps.shortestDegrees(angle - center),
      });
      count += 2;
      continue;
    }
    const swingDeg = constraint?.swingDeg ?? null;
    entries.push({
      kind: "box",
      bone,
      axes: [
        { name: "flexion", range: constraint?.flexion ?? null },
        { name: "abduction", range: constraint?.abduction ?? null },
        { name: "twist", range: constraint?.twist ?? null },
      ],
      swingDeg,
    });
    count += swingDeg === null ? 3 : 4;
  }

  const scale = Q.DEG2RAD * lever;
  const penalty = 90 * scale;

  return {
    count,
    append(pose, bones, out) {
      let jointMap: Map<Bone, IAutoMoviePose["joints"][number]> | undefined;
      for (const entry of entries) {
        if (entry.kind === "swingTwist") {
          const boneFrame = bones[entry.boneIndex];
          const parentRot = entry.parentIndex < 0
            ? (pose.root?.rotation ?? Q.identity())
            : bones[entry.parentIndex]?.worldRotation;
          if (!boneFrame || !parentRot) {
            out.push(penalty, penalty);
            continue;
          }
          const localRot = Q.multiply(
            entry.undoRest,
            Q.multiply(Q.inverse(parentRot), boneFrame.worldRotation),
          );
          const reading = entry.read(localRot);
          const swingSigned = (reading.swing - entry.radius(reading.azimuth)) * scale;
          const turned = entry.alias(reading.twist);
          const twistSigned = Math.max(entry.twist.min - turned, turned - entry.twist.max) * scale;
          out.push(swingSigned, twistSigned);
          continue;
        }
        jointMap ??= new Map(pose.joints.map((j) => [j.bone, j]));
        const joint = jointMap.get(entry.bone);
        for (const { name, range } of entry.axes) {
          const actual = joint?.[name] ?? 0;
          const excess = range === null
            ? Math.abs(actual)
            : Math.max(actual - range.max, range.min - actual);
          out.push(excess * scale);
        }
        if (entry.swingDeg !== null) {
          const swing = Rom.swingConeAngle(
            joint?.flexion ?? 0,
            joint?.abduction ?? 0,
          );
          out.push((swing - entry.swingDeg) * scale);
        }
      }
    },
    appendPenalty(out) {
      for (let i = 0; i < count; ++i) out.push(penalty);
    },
  };
}

interface IArmRomInequalityEvaluator {
  readonly count: number;
  append(
    pose: IAutoMoviePose,
    bones: IAutoMovieResolvedBones,
    out: number[],
  ): void;
  appendPenalty(out: number[]): void;
}

type AxisName = "flexion" | "abduction" | "twist";

interface ISwingTwistEntry {
  readonly kind: "swingTwist";
  readonly boneIndex: number;
  readonly parentIndex: number;
  readonly undoRest: ReturnType<typeof Q.inverse>;
  readonly read: ReturnType<typeof K.prepareReadSwingTwist>;
  readonly radius: ReturnType<typeof K.prepareSwingTwistRadius>;
  readonly twist: IAutoMovieAngleRange;
  readonly alias: (angle: number) => number;
}

interface IBoxEntry {
  readonly kind: "box";
  readonly bone: Bone;
  readonly axes: readonly { readonly name: AxisName; readonly range: IAutoMovieAngleRange | null }[];
  readonly swingDeg: number | null;
}

type BoneEntry = ISwingTwistEntry | IBoxEntry;
