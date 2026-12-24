import {
  AutoMovieGeometryJointRomOperations as JointRom,
  AutoMovieGeometryRigOperations as Rig,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  AutoMovieSkinHelperBone,
  IAutoMovieConstraintValidation,
  IAutoMovieGeometryError,
  IAutoMovieHelperPose,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieJointPose,
  IAutoMoviePose,
} from "@automovie/interface";

import { humanResultFailure } from "../result/humanResultFailure";
import { AutoMovieHumanoidJointAxes } from "../../rom/AutoMovieHumanoidJointAxes";

/**
 * Read which pose a skin draws of the one it is asked for.
 *
 * A joint or helper past its limit is drawn as asked, but a helper that follows
 * a moving joint stops at its limit. One that the skin does not have is left
 * out, and of a repeated one the last counts. A root without a rotation stands
 * upright, and a helper keeps its size when asked for one that is not above zero. A pose of another skeleton moves the joints that this one
 * has too. Each of these is named by a warning.
 */
export function prepareAdmitHumanSkinPose(
  { skeleton, jointAxes }: Pick<IAutoMovieHumanPreparedSkin, "skeleton" | "jointAxes">,
): (
  pose: IAutoMoviePose,
) => { drawn: IAutoMoviePose; warnings: IAutoMovieGeometryError[] } {
  const known: ReadonlySet<AutoMovieHumanoidBone> = new Set(
    skeleton.bones.map(({ bone }) => bone),
  );
  const helpers: ReadonlySet<AutoMovieSkinHelperBone> = new Set(
    skeleton.helpers?.map(({ bone }) => bone),
  );
  // The gate that motion's poses pass, on the skin's own axes.
  const scans: Map<AutoMovieHumanoidBone, ReturnType<typeof JointRom.prepareScanJointRom>> = new Map();
  for (const bone of skeleton.bones)
    if (bone.constraint !== null)
      scans.set(bone.bone, JointRom.prepareScanBoneRom(
        bone, bone.constraint, jointAxes[bone.bone] ?? AutoMovieHumanoidJointAxes[bone.bone],
      ));

  return (pose) => {
    const warnings: IAutoMovieGeometryError[] = [];
    const warn = (
      reason: string,
      value: unknown,
      expected: string,
      path: string = "$input.pose",
    ): void => {
      const [finding] = humanResultFailure(
        reason,
        path,
        value,
        expected,
        "mesh",
      ).errors;
      warnings.push({ ...finding!, severity: "warning" });
    };
    const drawn: IAutoMoviePose = { ...pose, skeleton: skeleton.id };
    if (pose.skeleton !== skeleton.id)
      warn(`The pose is of the skeleton "${pose.skeleton}". The joints that this skin has too are drawn.`, pose.skeleton, `the skeleton "${skeleton.id}"`);
    if (pose.root !== null) {
      const { x, y, z, w } = pose.root.rotation;
      if (Math.hypot(x, y, z, w) < 1e-6) {
        warn(
          "The root has a rotation of no length. It is drawn upright.",
          pose.root.rotation,
          "a rotation of unit length",
        );
        drawn.root = { ...pose.root, rotation: { x: 0, y: 0, z: 0, w: 1 } };
      }
    }

    const joints: Map<AutoMovieHumanoidBone, IAutoMovieJointPose> = new Map();
    for (const joint of pose.joints) {
      if (!known.has(joint.bone)) {
        warn(
          `This skin has no joint "${joint.bone}", so its turn is not drawn.`,
          joint.bone,
          "a joint of this skin",
        );
        continue;
      }
      if (joints.has(joint.bone))
        warn(`The joint "${joint.bone}" is posed more than once. The last is drawn.`, joint.bone, "one pose for each joint");
      joints.set(joint.bone, joint);
    }
    if (joints.size !== pose.joints.length) drawn.joints = [...joints.values()];
    for (const joint of drawn.joints)
      scans.get(joint.bone)?.(joint, (part, actual, overshoot): void => {
        // A solved pose is only as exact as this.
        if (overshoot <= JointRom.ANGLE_PAST_RANGE) return;
        warn(`The ${part} ${actual} of "${joint.bone}" is ${overshoot} degrees past its limit. It is drawn as asked.`, actual, "an angle within the limit of the joint");
      });

    if (!pose.helpers?.length) return { drawn, warnings };
    const posed: Map<AutoMovieSkinHelperBone, IAutoMovieHelperPose> = new Map();
    for (const helper of pose.helpers) {
      if (!helpers.has(helper.bone)) {
        warn(
          `This skin has no helper "${helper.bone}", so its pose is not drawn.`,
          helper.bone,
          "a helper of this skin",
          "$input.pose.helpers",
        );
        continue;
      }
      if (posed.has(helper.bone))
        warn(`The helper "${helper.bone}" is posed more than once. The last is drawn.`, helper.bone, "one pose for each helper", "$input.pose.helpers");
      const { scale } = helper;
      const flat: boolean = !!scale &&
        !(scale.x > 0 &&
        scale.y > 0 &&
        scale.z > 0);
      if (flat)
        warn(`The helper "${helper.bone}" has no size along one axis. It keeps its own size.`, scale, "a scale above zero", "$input.pose.helpers");
      posed.set(helper.bone, flat ? { ...helper, scale: null } : helper);
    }
    drawn.helpers = [...posed.values()];
    const read: IAutoMovieConstraintValidation = Rig.validatePose(
      { skeleton: skeleton.id, root: null, joints: [], helpers: drawn.helpers },
      skeleton,
    );
    if (!read.success) for (const { path, value, expected } of read.errors) {
      const { bone } = drawn.helpers[Number(/\d+/u.exec(path)![0])]!;
      warn(
        `The helper "${bone}" is past its limit: ${path} is ${String(value)}. It is drawn as asked, or at the limit while it follows a moving joint.`,
        value,
        expected,
        "$input.pose.helpers",
      );
    }
    return { drawn, warnings };
  };
}
