import type {
  IAutoMovieIntersectsPerspectiveFrustumSegment,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { deliveryCropNdc } from "./deliveryCropNdc";
import { localSegmentMeetsPerspectiveFrustum } from "./localSegmentMeetsPerspectiveFrustum";

export function intersectsPerspectiveFrustumSegment(
  props: IAutoMovieIntersectsPerspectiveFrustumSegment.IProps,
): boolean {
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    props.camera.rotation,
  );
  function local(point: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(point, props.camera.position),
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
