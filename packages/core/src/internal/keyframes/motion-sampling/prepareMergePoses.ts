import {
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieTransform,
} from "@automovie/interface";

/**
 * Prepare the union of a nonempty list of admitted same-skeleton poses by bone
 * with later joints winning. Bone order follows first appearance, root is the
 * last non-null value, and the first pose supplies skeleton identity. Returned
 * joint/root objects are borrowed.
 */
export function prepareMergePoses(): (
  poses: IAutoMoviePose[],
) => IAutoMoviePose {
  return (poses: IAutoMoviePose[]): IAutoMoviePose => {
    if (poses.length === 0) throw new Error("merge poses must not be empty");

    const joints: IAutoMovieJointPose[] = [];
    let root: IAutoMovieTransform | null = poses[0]!.root;
    for (const pose of poses) {
      if (pose.root !== null) root = pose.root;
      for (const joint of pose.joints) {
        const place: number = joints.findIndex(
          (earlier: IAutoMovieJointPose): boolean =>
            earlier.bone === joint.bone,
        );
        if (place < 0) joints.push(joint);
        else joints[place] = joint;
      }
    }
    return {
      skeleton: poses[0]!.skeleton,
      root,
      joints,
    };
  };
}
