import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  prepareHumanColliderPlacement,
} from "../../../../posture/internal/prepareHumanColliderPlacement";
import { preparePoseBones } from "../../../../posture/internal/preparePoseBones";
import {
  prepareResolveHumanPosture,
} from "../../../../posture/internal/prepareResolveHumanPosture";
import type { IShapeFrame } from "./IShapeFrame";
import { projectShape } from "./projectShape";
import { shapeFrame } from "./shapeFrame";

/**
 * A fixed joint-only shape's support projection along varying unit normals in
 * the coordinate frame of the supplied posture. Rigid translation and
 * rotation are handled by the caller when selecting the normal and plane.
 */
export function prepareStuntFallSupport(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
): (normal: IAutoMovieVector3) => number {
  const shapes: IShapeFrame[] = prepareHumanColliderPlacement(body)(
    preparePoseBones(body)(prepareResolveHumanPosture(body)(posture).pose),
  ).flatMap(({ pose, shapes }) =>
    shapes.map(
      (shape: IAutoMoviePhysicalShape): IShapeFrame =>
        shapeFrame(pose, shape),
    ),
  );
  return (normal: IAutoMovieVector3): number => {
    let least: number = Infinity;
    for (const shape of shapes)
      least = Math.min(least, projectShape(shape, normal));
    return least;
  };
}
