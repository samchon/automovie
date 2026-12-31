import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHullSupport } from "../physical-shape/support/prepareHullSupport";
import { inverse, multiply, rotateVector } from "../rotation/quaternion";
import { add, dot } from "../vectors/vector3";

/**
 * Prepare the interval that a shape covers along a world direction.
 *
 * The shape is bound here, so a later edit of its record needs a new reader. The
 * interval runs from the lowest to the highest projection onto the axis, in metres
 * from the world origin.
 *
 * @param shape The shape, placed by its parent pose and its own transform.
 * @returns Reads the interval at a parent pose along a unit axis.
 */
export function preparePhysicalShapeSpan(
  shape: IAutoMoviePhysicalShape,
): (
  pose: IAutoMovieRigidTransform,
  axis: IAutoMovieVector3,
) => readonly [number, number] {
  const position: IAutoMovieVector3 = { ...shape.transform.position };
  const rotation: IAutoMovieQuaternion = { ...shape.transform.rotation };
  const reach: (local: IAutoMovieVector3) => readonly [number, number] =
    prepareReach(shape);
  return (
    pose: IAutoMovieRigidTransform,
    axis: IAutoMovieVector3,
  ): readonly [number, number] => {
    const centre: number = dot(
      add(pose.position, rotateVector(pose.rotation, position)),
      axis,
    );
    // The axis in the shape's own frame, so local points project directly.
    const [low, high]: readonly [number, number] = reach(
      rotateVector(inverse(multiply(pose.rotation, rotation)), axis),
    );
    return [centre + low, centre + high];
  };
}

/** Prepare the interval about the shape's own origin, along an axis in its own frame. */
function prepareReach(
  shape: IAutoMoviePhysicalShape,
): (local: IAutoMovieVector3) => readonly [number, number] {
  switch (shape.kind) {
    case "sphere": {
      const { radius } = shape;
      return () => [-radius, radius];
    }
    case "capsule": {
      const { radius, halfLength } = shape;
      return ({ y }) => {
        const half: number = radius + halfLength * Math.abs(y);
        return [-half, half];
      };
    }
    case "box": {
      const { x: hx, y: hy, z: hz } = shape.halfExtents;
      return ({ x, y, z }) => {
        const half: number =
          hx * Math.abs(x) + hy * Math.abs(y) + hz * Math.abs(z);
        return [-half, half];
      };
    }
    case "hull": {
      const points: readonly IAutoMovieVector3[] = shape.points.map(
        ({ x, y, z }) => ({ x, y, z }),
      );
      const support: ReturnType<typeof prepareHullSupport> =
        prepareHullSupport(points);
      let once: boolean = true;
      return (local) => {
        // A reader that is asked once needs no index, so one scan reads both ends.
        if (once) {
          once = false;
          let least: number = Infinity;
          let most: number = -Infinity;
          for (const point of points) {
            const at: number = dot(point, local);
            if (at < least) least = at;
            if (at > most) most = at;
          }
          return [least, most];
        }
        const project = (index: number): number => dot(points[index]!, local);
        const { x, y, z } = local;
        const low: number = support(-x, -y, -z, (index) => -project(index));
        const high: number = support(x, y, z, project);
        return [project(low), project(high)];
      };
    }
  }
}
