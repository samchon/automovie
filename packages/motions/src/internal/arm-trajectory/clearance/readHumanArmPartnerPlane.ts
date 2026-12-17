import { AutoMovieCorePhysics, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISwept } from "../human-arm-trajectory-sweep/ISwept";

/**
 * A single supporting plane for both ends of a crossing chord. The nearest
 * face can switch across the chord and send its ends to opposite sides.
 * Prefer an exit perpendicular to travel, facing the moving arm's shoulder.
 * Keep the direct shoulder direction if the projection cuts off the shoulder.
 */
export function readHumanArmPartnerPlane(
  shape: IAutoMovieMotionHumanArmGeometry.IShape,
  shoulder: IAutoMovieVector3,
  sweep: Pick<ISwept, "start" | "to">,
): IPlane | undefined {
  const support: ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapeSupport> =
    AutoMovieCorePhysics.preparePhysicalShapeSupport(shape.shape);
  function plane(direction: IAutoMovieVector3): IPlane | undefined {
    const length: number = AutoMovieCoreVector3.length(direction);
    if (length === 0) return undefined;
    const normal: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
      direction,
      1 / length,
    );
    const point: IAutoMovieVector3 = support(shape.pose, normal);
    return AutoMovieCoreVector3.dot(normal, AutoMovieCoreVector3.subtract(shoulder, point)) > 0
      ? { point, normal }
      : undefined;
  }
  const arm: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    shoulder,
    shape.centre,
  );
  const travel: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    sweep.to,
    sweep.start,
  );
  const length: number = AutoMovieCoreVector3.length(travel);
  if (length === 0) return plane(arm);
  const along: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
    travel,
    1 / length,
  );
  return plane(AutoMovieCoreVector3.addScaled(
    arm, along, -AutoMovieCoreVector3.dot(arm, along),
  )) ?? plane(arm);
}

interface IPlane {
  point: IAutoMovieVector3;
  normal: IAutoMovieVector3;
}
