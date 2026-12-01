import type { IAutoMovieDeliveryCropNdc } from "@automovie/interface";
import { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { IFrustumCornersProps } from "./IFrustumCornersProps";

/*
 * The eight world corners of a perspective frustum, near plane first.
 */
export function frustumCorners(
  props: IFrustumCornersProps,
  halfX: number,
  crop: IAutoMovieDeliveryCropNdc,
): IAutoMovieVector3[] {
  return [props.near, props.far].flatMap((depth: number): IAutoMovieVector3[] =>
    [crop.left, crop.right].flatMap((sx: number): IAutoMovieVector3[] =>
      [crop.bottom, crop.top].map(
        (sy: number): IAutoMovieVector3 =>
          AutoMovieEngineVector3.add(
            props.camera.position,
            AutoMovieEngineQuaternion.rotateVector(props.camera.rotation, {
              x: sx * depth * halfX,
              y: sy * depth * props.halfY,
              z: -depth,
            }),
          ),
      ),
    ),
  );
}
