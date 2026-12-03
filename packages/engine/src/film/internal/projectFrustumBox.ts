import type {
  IAutoMovieDeliveryCropNdc,
  IAutoMovieIntersectsPerspectiveFrustumBox,
  IAutoMovieResolvedCamera,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { BOX_EDGES } from "./BOX_EDGES";
import { frustumCorners } from "./frustumCorners";
import { localSegmentMeetsPerspectiveFrustum } from "./localSegmentMeetsPerspectiveFrustum";
import { segmentMeetsBox } from "./segmentMeetsBox";

/*
 * Clip both sets of edges, visiting the box's viewing depths before clipping
 * when the caller needs them. The same camera-local corners serve both reads.
 */
export function projectFrustumBox(
  props: IAutoMovieIntersectsPerspectiveFrustumBox.IProps,
  crop: IAutoMovieDeliveryCropNdc,
  readDepth?: (depth: number) => void,
): boolean {
  const halfX: number = props.halfY * props.aspect;
  const corners: IAutoMovieVector3[] = AutoMovieEngineVector3.boxCorners(
    props.min,
    props.max,
  ).map(prepareCameraLocal(props.camera));
  if (readDepth !== undefined)
    for (const { z } of corners) readDepth(-z);
  for (const [from, to] of BOX_EDGES)
    if (
      localSegmentMeetsPerspectiveFrustum({
        from: corners[from]!,
        to: corners[to]!,
        near: props.near,
        far: props.far,
        halfX,
        halfY: props.halfY,
        crop,
      })
    )
      return true;
  const lens: IAutoMovieVector3[] = frustumCorners(props, halfX, crop);
  for (const [from, to] of BOX_EDGES)
    if (segmentMeetsBox(lens[from]!, lens[to]!, props.min, props.max))
      return true;
  return false;
}

/* Bring world positions into one resolved camera's frame. */
export function prepareCameraLocal(
  camera: IAutoMovieResolvedCamera,
): (point: IAutoMovieVector3) => IAutoMovieVector3 {
  const inverse = AutoMovieEngineQuaternion.inverse(camera.rotation);
  return (point): IAutoMovieVector3 =>
    AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(point, camera.position),
    );
}
