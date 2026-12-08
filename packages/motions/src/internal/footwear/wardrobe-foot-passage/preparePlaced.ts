import {
  AutoMovieEngineBoneIndex,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IPlacedSegment } from "./IPlacedSegment";
import type { IPreparedShape } from "./IPreparedShape";

/**
 * The foot's and the toes' segments, each placed by its posed bone with its
 * rest turn on the bone kept, in a frame.
 */
export function preparePlaced(
  body: IAutoMovieMotionHumanActionContext["body"],
  side: AutoMovieHumanSide,
): (
  bones: IAutoMovieResolvedBones,
  frame: IAutoMovieRigidTransform,
) => IPlacedSegment[] {
  const foot: string = side === "left" ? "leftFoot" : "rightFoot";
  const toes: string = side === "left" ? "leftToes" : "rightToes";
  const segments: readonly {
    neutral: IAutoMovieQuaternion;
    shapes: readonly IPreparedShape[];
    index: number;
  }[] = body.profile.segments
    .filter(
      (segment: IAutoMoviePhysicalSegment): boolean =>
        segment.bone === foot || segment.bone === toes,
    )
    .map(
      (
        segment: IAutoMoviePhysicalSegment,
      ): {
        neutral: IAutoMovieQuaternion;
        shapes: readonly IPreparedShape[];
        index: number;
      } => ({
        neutral: segment.neutral.rotation,
        shapes: segment.shapes.map(
          (shape: IAutoMoviePhysicalShape): IPreparedShape => ({
            shape,
            bounds: AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape),
          }),
        ),
        index: AutoMovieEngineBoneIndex[segment.bone as AutoMovieHumanoidBone],
      }),
    );
  return (
    bones: IAutoMovieResolvedBones,
    frame: IAutoMovieRigidTransform,
  ): IPlacedSegment[] => {
    const relative: ReturnType<typeof AutoMovieEngineRigidTransform.prepareRelative> =
      AutoMovieEngineRigidTransform.prepareRelative(frame);
    return segments.map(({ neutral, shapes, index }): IPlacedSegment => {
      const bone: IAutoMovieResolvedBone = bones[index]!;
      return {
        shapes,
        pose: relative({
          position: bone.worldPosition,
          rotation: AutoMovieEngineQuaternion.multiply(
            bone.worldRotation,
            neutral,
          ),
        }),
      };
    });
  };
}
