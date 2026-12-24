import {
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryRigOperations as Rig,
  AutoMovieGeometryJointRomOperations as Rom,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieCompilerFinding,
  IAutoMoviePhysicalShape,
  IAutoMovieResult,
  IAutoMovieSkeleton,
  IAutoMovieCompilerMotion as Motion,
} from "@automovie/interface";

import { motionFinding } from "../motion/motionFinding";
import type { IBodyGeometry } from "../performance/IBodyGeometry";
import type { IPowerLink } from "./IPowerLink";

export function bindPowerDigits(
  skeleton: IAutoMovieSkeleton,
  segments: IBodyGeometry["segments"],
  side: Motion.IPowerGripRequest["side"],
): IAutoMovieResult<ReadonlyMap<Digit, readonly IPowerLink[]>, IAutoMovieCompilerFinding, null> {
  const records = new Map(skeleton.bones.map((bone) => [bone.bone, bone]));
  const shapes = new Map<string, readonly IAutoMoviePhysicalShape[]>(
    segments.map((segment) => [segment.bone, segment.shapes]),
  );
  const digits = new Map<Digit, IPowerLink[]>();
  const errors: IAutoMovieCompilerFinding[] = [];
  for (const digit of ["Thumb", "Index", "Middle", "Ring", "Little"] as const) {
    const names: readonly Bone[] = digit === "Thumb"
      ? [`${side}ThumbMetacarpal`, `${side}ThumbProximal`, `${side}ThumbDistal`]
      : [
          `${side}${digit}Proximal`,
          `${side}${digit}Intermediate`,
          `${side}${digit}Distal`,
        ];
    const links: IPowerLink[] = [];
    for (const [i, bone] of names.entries()) {
      const record = records.get(bone);
      const parent: Bone = i === 0 ? `${side}Hand` : names[i - 1]!;
      const path = ["subject", bone];
      if (!record || record.parent !== parent) {
        errors.push(
          motionFinding(
            "motion.powerGrip",
            "reference",
            path,
            bone,
            `a child of ${parent}`,
            "The digit is missing or disconnected.",
            "Bind the complete digit to this wrist.",
          ),
        );
        continue;
      }
      const capsules = shapes.get(bone)?.filter(
        (shape) => shape.kind === "capsule",
      );
      const capsule = capsules?.length === 1 ? capsules[0] : undefined;
      if (capsule && capsule.radius > 0 && capsule.halfLength >= 0) {
        // Measured phalanx capsule.
      } else errors.push(motionFinding("motion.powerGrip", "reference", path, bone, "one measured phalanx capsule",
        "The physical segment lacks a unique usable capsule.", "Retain the measured digit solids."));
      const constraint = Rom.readJointRomConstraint(bone, record.constraint);
      const range = constraint?.flexion;
      if (range && range.min <= 0 && range.max >= 0 && range.max <= 180) {
        // Valid clinical flexion range containing zero.
      } else {
        errors.push(
          motionFinding(
            "motion.powerGrip",
            "range",
            path,
            bone,
            "a flat start and a flexion limit up to 180 degrees",
            "The digit cannot close from neutral within a half turn.",
            "Supply a clinical flexion range containing zero.",
          ),
        );
        continue;
      }
      if (!capsule) continue;
      const clamp = Rig.prepareConstraintClamp(bone, constraint, () =>
        K.swingTwistRangeOf(bone, skeleton),
      );
      const flat = clamp({ bone, flexion: 0, abduction: 0, twist: 0 });
      if (flat.flexion !== 0 || flat.abduction !== 0 || flat.twist !== 0)
        errors.push(motionFinding("motion.powerGrip", "range", path, bone, "an admitted flat pose",
          "The neutral digit violates its joint limits.", "Provide a hand that admits the flat start."));
      links.push({ record, capsule, maximum: range.max, clamp });
    }
    digits.set(digit, links);
  }
  return errors.length
    ? { success: false, value: null, errors }
    : { success: true, value: digits };
}

type Digit = Motion.IPowerDigit["digit"];
