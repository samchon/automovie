import {
  AutoMovieGeometryBodySolveOperations as Solve,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryHumanoidRomOperations as Humanoid,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone as Bone,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieModelProducts,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";

import { BODY_LIMBS } from "./BODY_LIMBS";
import { prepareBodyClearance } from "./prepareBodyClearance";
import { prepareLimbPlacing } from "./prepareLimbPlacing";

/** The joints of the whole body. Fingers, eyes and the jaw move after it. */
const MOVABLE: ReadonlySet<Bone> = new Set<Bone>([
  "spine", "chest", "upperChest", "neck", "head",
  "leftShoulder", "leftUpperArm", "leftLowerArm", "leftHand",
  "rightShoulder", "rightUpperArm", "rightLowerArm", "rightHand",
  "leftUpperLeg", "leftLowerLeg", "leftFoot", "leftToes",
  "rightUpperLeg", "rightLowerLeg", "rightFoot", "rightToes",
]);

/**
 * Prepare the body of a rig for a change of the whole pose.
 *
 * A metre of root travel is measured against the length of the leg.
 */
export function prepareBody(skeleton: IAutoMovieSkeleton, segments: IAutoMovieModelProducts.IHumanSegments) {
  const rows = new Map(skeleton.bones.map((item) => [item.bone, item]));
  const constraint = (bone: Bone): IAutoMovieJointConstraint | null =>
    rows.get(bone)?.constraint ?? Humanoid.DEFAULT_HUMANOID_ROM[bone] ?? null;
  const link = (bone: Bone): number => V.length(rows.get(bone)?.rest.translation ?? { x: 0, y: 0, z: 0 });
  const stride: number = link("leftLowerLeg") + link("leftFoot");
  const masses: readonly { readonly bone: Bone; readonly mass: number; readonly centre: IAutoMovieVector3 }[] =
    segments.segments.flatMap(({ bone, mass, centerOfMass }) => rows.has(bone as Bone)
      ? [{ bone: bone as Bone, mass, centre: centerOfMass }] : []);
  const body = Solve.prepareArticulatedBody({
    skeleton, constraint, stride, bones: MOVABLE,
    jointAxes: AutoMovieGeometryHumanoidJointAxes, restFrames: Humanoid.HUMANOID_REST_FRAMES, segments: masses,
  });
  const changing: ReadonlySet<Bone> = new Set(body.variables.flatMap(({ bone }) => bone === null ? [] : [bone]));
  const scans = new Map([...changing].map((bone) => {
    const limits = constraint(bone);
    return [bone, limits && Rom.prepareScanJointRom(bone, limits)] as const;
  }));
  return {
    body, stride, changing, masses, mass: masses.reduce((sum, { mass }) => sum + mass, 0),
    /** Bring a held limb of a pose the rest of the way to its place. */
    place: prepareLimbPlacing(body),
    clearance: prepareBodyClearance(body, { segments, parents: new Map(skeleton.bones.map(({ bone, parent }) => [bone, parent])) }),
    /** Drop the turns about axes that a joint does not have. */
    admit(joints: readonly IAutoMovieJointPose[]): IAutoMovieJointPose[] {
      return joints.map((joint) => {
        const limits = changing.has(joint.bone) ? constraint(joint.bone) : null;
        if (!limits || limits.swingTwist) return joint;
        return { bone: joint.bone, flexion: limits.flexion ? joint.flexion : null,
          abduction: limits.abduction ? joint.abduction : null, twist: limits.twist ? joint.twist : null };
      });
    },
    /** What the joints of a limb exceed of their ranges. */
    limits(limb: AutoMovieHumanLimb, joints: ReadonlyMap<Bone, IAutoMovieJointPose>): Reader.ILimit[] {
      const limits: Reader.ILimit[] = [];
      for (const bone of BODY_LIMBS[limb]) {
        const { flexion, abduction, twist } = joints.get(bone) ?? { flexion: 0, abduction: 0, twist: 0 };
        scans.get(bone)?.({ bone, flexion: flexion ?? 0, abduction: abduction ?? 0, twist: twist ?? 0 },
          (axis, actual, excess) => limits.push({ joint: bone, axis, requestedDegrees: actual,
            appliedDegrees: actual, actualDegrees: actual, excessDegrees: excess }));
      }
      return limits;
    },
  };
}
