import type { AutoMovieCorePhysics } from "@automovie/core";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

import { prepareHumanArmShapeGap } from "./prepareHumanArmShapeGap";

/**
 * Bind each reachable geometry once across the trajectory's waypoint poses.
 * A material encounter can introduce another shape outside the knot set.
 */
export function prepareHumanArmShapeGaps(
  frames: readonly (readonly IAutoMovieMotionHumanArmGeometry.IFrame[])[],
  reachable: readonly (readonly (readonly number[])[])[],
): (
  shape: IAutoMovieMotionHumanArmGeometry.IShape,
) => AutoMovieCorePhysics.SegmentDistance {
  type Reader = ReturnType<typeof prepareHumanArmShapeGap>;
  const readers: Map<IAutoMoviePhysicalShape, Reader> = new Map();
  for (const [a, arm] of frames.entries())
    for (const [k, frame] of arm.entries())
      for (const index of reachable[a]![k]!) {
        const { shape }: IAutoMovieMotionHumanArmGeometry.IShape = frame.shapes[index]!;
        if (!readers.has(shape))
          readers.set(shape, prepareHumanArmShapeGap(shape));
      }
  return (
    { shape, pose }: IAutoMovieMotionHumanArmGeometry.IShape,
  ): AutoMovieCorePhysics.SegmentDistance =>
    (readers.get(shape) ?? prepareHumanArmShapeGap(shape))(pose);
}
