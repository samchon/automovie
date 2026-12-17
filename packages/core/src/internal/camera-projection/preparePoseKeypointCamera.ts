import type {
  IAutoMoviePoseKeypoint,
  IAutoMovieResolvePoseKeypoints,
  IAutoMovieResolvedCamera,
} from "@automovie/interface";

import type { AutoMovieCoreProjection } from "../../film/camera/AutoMovieCoreProjection";
import { DEFAULT_ASPECT } from "../film-shared/DEFAULT_ASPECT";
import type { INdcPoint } from "./INdcPoint";
import { prepareCameraLocal } from "./prepareCameraLocal";
import { prepareNdcProjection } from "./prepareNdcProjection";

export function preparePoseKeypointCamera(
  props: Pick<IAutoMovieResolvePoseKeypoints.IProps, "camera" | "aspect" | "crop">,
): (
  lens: IAutoMovieResolvedCamera,
) => AutoMovieCoreProjection.IPoseKeypointCamera {
  const halfY: number = Math.tan((props.camera.fovY * Math.PI) / 360);
  const aspect: number = props.aspect ?? DEFAULT_ASPECT;
  const project = prepareNdcProjection(halfY, aspect, props.crop);
  const { near, far } = props.camera;
  return (lens): AutoMovieCoreProjection.IPoseKeypointCamera => {
    const local = prepareCameraLocal(lens);
    return {
      keypoint: (bone, point): IAutoMoviePoseKeypoint => {
        const projected: INdcPoint = project(local(point));
        return {
          bone,
          x: (projected.ndcX + 1) / 2,
          y: (1 - projected.ndcY) / 2,
          inFrame:
            projected.depth >= near &&
            projected.depth <= far &&
            Math.abs(projected.ndcX) <= 1 &&
            Math.abs(projected.ndcY) <= 1,
        };
      },
      depth: (point): number => -local(point).z,
    };
  };
}
