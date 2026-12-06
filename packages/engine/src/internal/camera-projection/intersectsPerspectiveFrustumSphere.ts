import type {
  IAutoMovieDeliveryCropNdc,
  IAutoMovieIntersectsPerspectiveFrustumSphere,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { deliveryCropNdc } from "./deliveryCropNdc";
import { sphereMeetsSidePlanes } from "./sphereMeetsSidePlanes";

export function intersectsPerspectiveFrustumSphere(
  props: IAutoMovieIntersectsPerspectiveFrustumSphere.IProps,
): boolean {
  const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(props.camera.rotation),
    AutoMovieEngineVector3.subtract(props.center, props.camera.position),
  );
  const depth: number = -local.z;
  if (
    props.radius < 0 ||
    depth + props.radius < props.near ||
    depth - props.radius > props.far
  )
    return false;
  const halfX: number = props.halfY * props.aspect;
  const crop: IAutoMovieDeliveryCropNdc = deliveryCropNdc(props.crop);
  return sphereMeetsSidePlanes(
    local,
    depth,
    props.radius,
    halfX,
    props.halfY,
    crop,
  );
}
