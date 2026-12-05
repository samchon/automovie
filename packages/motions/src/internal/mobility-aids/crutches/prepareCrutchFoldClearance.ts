import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Slide the crutch away from a wrist's folded reach limit along the floor.
 *
 * Keep one contact-disc radius of clearance. The minimum-jerk integral keeps
 * the first and second derivatives continuous across the correction band.
 */
export function prepareCrutchFoldClearance(
  outward: IAutoMovieVector3,
  minimum: number,
  disc: number,
): (
  frame: IAutoMovieRigidTransform,
  shoulder: IAutoMovieVector3,
  wrist: IAutoMovieVector3,
) => IAutoMovieRigidTransform {
  const limit: number = minimum + disc;
  const slack: number = -disc;
  const width: number = 2 * disc;
  return (
    frame: IAutoMovieRigidTransform,
    shoulder: IAutoMovieVector3,
    wrist: IAutoMovieVector3,
  ): IAutoMovieRigidTransform => {
    const reach: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      wrist,
      shoulder,
    );
    const level: IAutoMovieVector3 = { x: reach.x, y: 0, z: reach.z };
    const horizontal: number = AutoMovieEngineVector3.length(level);
    const distance: number = Math.hypot(horizontal, reach.y);
    const missing: number = limit - distance;
    if (missing <= slack) return frame;
    let growth: number = missing;
    if (missing < disc) {
      const u: number = (missing + disc) / width;
      growth = width * u ** 4 * (2.5 - 3 * u + u * u);
    }
    const radius: number = distance + growth;
    const spread: number =
    Math.sqrt(Math.max(0, radius * radius - reach.y * reach.y)) - horizontal;
    const direction: IAutoMovieVector3 =
    horizontal === 0
      ? outward
      : AutoMovieEngineVector3.scale(level, 1 / horizontal);
    return {
      position: AutoMovieEngineVector3.addScaled(
        frame.position,
        direction,
        spread,
      ),
      rotation: frame.rotation,
    };
  };
}
