import type {
  AutoMovieHumanoidBone,
  IAutoMoviePoseKeypoint,
  IAutoMovieResolvePoseKeypoints,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonTopology,
} from "@automovie/interface";

import type { AutoMovieCoreProjection } from "../../film/camera/AutoMovieCoreProjection";
import { AutoMovieCoreDefaultKeypointBones } from "../../film/composition/AutoMovieCoreDefaultKeypointBones";
import { prepareResolveCameraAt } from "../camera-moves/prepareResolveCameraAt";
import { indexSkeletonTopology } from "../kinematics/forward-kinematics/indexSkeletonTopology";
import { prepareResolvePoseMap } from "../pose-resolution/prepareResolvePoseMap";
import { preparePoseKeypointCamera } from "./preparePoseKeypointCamera";
import { prepareScenePoseKeypoints } from "./prepareScenePoseKeypoints";

export function resolvePoseKeypoints(
  props: IAutoMovieResolvePoseKeypoints.IProps,
): IAutoMoviePoseKeypoint[] {
  const topology: IAutoMovieSkeletonTopology =
    indexSkeletonTopology(props.skeleton);
  const joints: AutoMovieHumanoidBone[] = (
    props.joints ?? AutoMovieCoreDefaultKeypointBones
  ).filter((bone: AutoMovieHumanoidBone): boolean =>
    topology.reachableBones.includes(bone),
  );
  const resolve = prepareResolvePoseMap(
    props.skeleton,
    undefined,
    undefined,
    topology,
    joints,
  );
  const project = prepareScenePoseKeypoints({ joints }, props.node.transform);
  const bones: IAutoMovieResolvedBones = resolve(props.pose);
  const camera: AutoMovieCoreProjection.IPoseKeypointCamera = preparePoseKeypointCamera(props)(
    prepareResolveCameraAt(
      props.camera.transform,
      props.cameraMotion ?? null,
      props.camera.id,
    )(props.time ?? 0),
  );
  return project(bones, camera);
}
