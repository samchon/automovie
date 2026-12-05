import { AutoMovieEnginePhysicalHullFaces } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanColliderPlacementMirrorPoint } from "./humanColliderPlacementMirrorPoint";
import { humanColliderPlacementMirrorTurn } from "./humanColliderPlacementMirrorTurn";

/**
 * A neutral row reflected in the median plane: its offset, turn and shapes.
 */
export function humanColliderPlacementMirrored(
  segment: IAutoMovieMotionHumanColliders.ISegment,
  bone: string,
): IAutoMovieMotionHumanColliders.ISegment {
  return {
    bone,
    offset: humanColliderPlacementMirrorPoint(segment.offset),
    rotation: humanColliderPlacementMirrorTurn(segment.rotation),
    shapes: segment.shapes.map(
      (shape: IAutoMoviePhysicalShape): IAutoMoviePhysicalShape => {
        const transform: IAutoMovieRigidTransform = {
          position: humanColliderPlacementMirrorPoint(shape.transform.position),
          rotation: humanColliderPlacementMirrorTurn(shape.transform.rotation),
        };
        if (shape.kind !== "hull") return { ...shape, transform };
        const points: IAutoMovieVector3[] =
          AutoMovieEnginePhysicalHullFaces.mirrorX(shape.points);
        return {
          ...shape,
          transform,
          points,
          ...(shape.hull === undefined
            ? {}
            : {
                hull: AutoMovieEnginePhysicalHullFaces.mirrorHull(
                  points,
                  shape.hull,
                ),
              }),
        };
      },
    ),
  };
}
