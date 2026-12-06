import type {
  IAutoMovieIntersectsPerspectiveFrustumSegment,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { deliveryCropNdc } from "./deliveryCropNdc";
import { localSegmentMeetsPerspectiveFrustum } from "./localSegmentMeetsPerspectiveFrustum";
import { inverse, rotateVector } from "../rotation/quaternion";
import { subtract } from "../vectors/vector3";

export function intersectsPerspectiveFrustumSegment(
  props: IAutoMovieIntersectsPerspectiveFrustumSegment.IProps,
): boolean {
  const inverted: IAutoMovieQuaternion = inverse(props.camera.rotation);
  function local(point: IAutoMovieVector3): IAutoMovieVector3 {
    return rotateVector(
      inverted,
      subtract(point, props.camera.position),
    );
  }
  return localSegmentMeetsPerspectiveFrustum({
    from: local(props.from),
    to: local(props.to),
    near: props.near,
    far: props.far,
    halfX: props.halfY * props.aspect,
    halfY: props.halfY,
    crop: deliveryCropNdc(props.crop),
  });
}
