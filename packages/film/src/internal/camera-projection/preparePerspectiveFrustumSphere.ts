import type {
  IAutoMovieDeliveryCrop,
  IAutoMovieResolvedCamera,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareCameraLocal } from "./prepareCameraLocal";
import { prepareSphereSidePlanes } from "./prepareSphereSidePlanes";

export function preparePerspectiveFrustumSphere(
  props: {
    camera: IAutoMovieResolvedCamera;
    near: number;
    far: number;
    halfY: number;
    aspect: number;
    crop?: IAutoMovieDeliveryCrop;
  },
): (center: IAutoMovieVector3, radius: number) => boolean {
  const { near, far, halfY } = props;
  const localAt = prepareCameraLocal(props.camera);
  const halfX: number = halfY * props.aspect;
  const sides = prepareSphereSidePlanes(halfX, halfY, props.crop);
  return (center, radius): boolean => {
    const local: IAutoMovieVector3 = localAt(center);
    const depth: number = -local.z;
    return radius < 0 || depth + radius < near || depth - radius > far
      ? false
      : sides(local, depth, radius);
  };
}
