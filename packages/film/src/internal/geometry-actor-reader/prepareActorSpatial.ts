import type {
  IAutoMovieGeometryActorReader,
  IAutoMoviePose,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import { AutoMovieKinematicsSequence } from "@automovie/kinematics";

import type { IPreparedActorSample } from "./IPreparedActorSample";
import { actorPosition } from "./actorPosition";
import { prepareActorSample } from "./prepareActorSample";
import { requireReader } from "./requireReader";

/** Bind an actor's pose, node placement and root position at its row slots. */
export function prepareActorSpatial(
  actor: IAutoMovieGeometryActorReader.ICompiledActor,
  slots: readonly number[],
): IPreparedActorSample<IAutoMovieGeometryActorReader.ISpatialSample> {
  const { node, model } = actor;
  const skeleton: IAutoMovieSkeleton | null = model.skeleton;
  return prepareActorSample(
    actor,
    slots,
    (motion) => requireReader(AutoMovieKinematicsSequence.prepareSamplePose(motion)),
    (): IAutoMoviePose =>
      node.pose ?? { skeleton: skeleton?.id ?? "unrigged", root: null, joints: [] },
    (pose, nodeTransform): IAutoMovieGeometryActorReader.ISpatialSample => ({
      pose: { ...pose, root: null },
      nodeTransform,
      poseRoot: pose.root,
      position: actorPosition(pose.root, nodeTransform),
    }),
  );
}
