import type {
  AutoMovieSkinHelperBone,
  IAutoMovieHelperBone,
  IAutoMovieHelperPose,
  IAutoMoviePose,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IJointComposer } from "../kinematics/joint-rotation/IJointComposer";
import { prepareJointToQuaternion } from "../pose-resolution/prepareJointToQuaternion";
import { multiply } from "../rotation/quaternion";

/** One helper's posed local frame relative to its parent. */
type IHelperLocal = Pick<IAutoMovieTransform, "translation" | "rotation">;

/**
 * Prepare the posed local frames of a skeleton's helpers from a pose's helper
 * articulation.
 *
 * A helper's local rotation is its rest rotation times its clinical angles
 * composed on its axes, as a humanoid bone's is, and its local translation is
 * its rest translation plus the pose's slide. A helper the pose does not list
 * rests. The pose is read as given: gaze, expression joints, follow and the
 * clamp are resolved on it before.
 *
 * @param helpers The skeleton's helpers, parents before children.
 * @returns The reader of a pose, listing one local frame per helper in
 *   `helpers` order, in records reused across calls.
 */
export function prepareHelperLocals(
  helpers: readonly IAutoMovieHelperBone[],
): (
  pose: Pick<IAutoMoviePose, "helpers">,
) => readonly Pick<IAutoMovieTransform, "translation" | "rotation">[] {
  const slots: Map<AutoMovieSkinHelperBone, number> = new Map(
    helpers.map((helper: IAutoMovieHelperBone, index: number): [
      AutoMovieSkinHelperBone,
      number,
    ] => [helper.bone, index]),
  );
  const compose: IJointComposer[] = helpers.map(
    (helper: IAutoMovieHelperBone): IJointComposer =>
      prepareJointToQuaternion(helper.axes),
  );
  const output: IHelperLocal[] = helpers.map(
    (helper: IAutoMovieHelperBone): IHelperLocal => ({
      translation: { ...helper.rest.translation },
      rotation: helper.rest.rotation,
    }),
  );
  return (
    pose: Pick<IAutoMoviePose, "helpers">,
  ): readonly Pick<IAutoMovieTransform, "translation" | "rotation">[] => {
    for (let i: number = 0; i < helpers.length; ++i) {
      const rest = helpers[i]!.rest;
      output[i]!.rotation = rest.rotation;
      output[i]!.translation.x = rest.translation.x;
      output[i]!.translation.y = rest.translation.y;
      output[i]!.translation.z = rest.translation.z;
    }
    for (const helper of pose.helpers ?? []) {
      const slot: number | undefined = slots.get(helper.bone);
      if (slot === undefined) continue;
      const local: IHelperLocal = output[slot]!;
      if (!isUnturned(helper))
        local.rotation = multiply(
          helpers[slot]!.rest.rotation,
          compose[slot]!(helper),
        );
      const slide = helper.translation;
      if (slide !== undefined && slide !== null) {
        local.translation.x += slide.x;
        local.translation.y += slide.y;
        local.translation.z += slide.z;
      }
    }
    return output;
  };
}

function isUnturned(pose: IAutoMovieHelperPose): boolean {
  return (
    (pose.flexion ?? 0) === 0 &&
    (pose.abduction ?? 0) === 0 &&
    (pose.twist ?? 0) === 0
  );
}
