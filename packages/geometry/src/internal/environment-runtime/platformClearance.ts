import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { placedExtent } from "../family/placedExtent";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import {
  inverse,
  prepareCompose,
  preparePoint,
} from "../rigid-transforms/rigidTransform";
import { of } from "../rigid-transforms/transform/of";
import type { ISpatialPathTable } from "../spatial-path/ISpatialPathTable";
import { spanDerivative } from "../spatial-path/spanDerivative";
import { spatialFrame } from "../spatial-path/spatialFrame";
import * as V from "../vectors/vector3";

/** Prepare one envelope per Hermite span, independently of its arc table resolution. */
export function platformClearance(
  table: ISpatialPathTable,
  cars: readonly IAutoMovieWorldBounds[],
) {
  const spans = table.cells.filter((cell) => cell.low === 0).map((
    { span, start },
  ) => {
    const end = spanDerivative(span, 1);
    // Cubic Bezier endpoint derivatives are three times the adjacent control edges.
    const controls = [span.a, V.add(span.a, V.scale(span.linear, 1 / 3)),
      V.subtract(span.b, V.scale(end, 1 / 3)), span.b];
    const middle = V.add(span.linear, span.quadratic);
    const straight = span.tilt === span.endTilt && [middle, end].every((v) =>
      V.dot(span.linear, v) > 0 && V.length(V.cross(span.linear, v)) === 0);
    return { controls, pose: straight ? spatialFrame(table, start) : undefined };
  });
  const radius = cars.reduce(
    (largest, { min, max }) =>
      Math.max(
        largest,
        Math.hypot(
          Math.max(-min.x, max.x),
          Math.max(-min.y, max.y),
          Math.max(-min.z, max.z),
        ),
      ),
    0,
  );
  const track = placeWeldDistance(spans.flatMap(({ controls }) => controls));
  return (
    station: IAutoMovieRigidTransform,
    platform: IAutoMovieWorldBounds,
  ) => {
    const transform = inverse(station);
    const local = preparePoint(transform);
    const relative = prepareCompose(transform);
    const eps = Math.max(
      track,
      placeWeldDistance([station.position, platform.min, platform.max]),
    );
    function separate(
      points: readonly IAutoMovieVector3[],
      padding: number,
    ): boolean {
      return (["z", "x", "y"] as const).some((axis) =>
        points.every((p) => p[axis] - padding >= platform.max[axis] - eps) ||
        points.every((p) => p[axis] + padding <= platform.min[axis] + eps));
    }
    for (const { controls, pose } of spans) {
      const hull = controls.map(local);
      if (separate(hull, radius)) continue;
      if (!pose) return null;
      // A straight span translates the box monotonically. The closing roll
      // displaces any corner by at most its radius times the total angle.
      const rotation = relative(pose).rotation;
      const roll = radius * Math.abs(table.closure);
      for (const car of cars) {
        const a = placedExtent(car, of(hull[0]!, rotation));
        const b = placedExtent(car, of(hull[3]!, rotation));
        if (!separate([a.min, a.max, b.min, b.max], roll)) return null;
      }
    }
    // Each delivered rail segment is the convex hull of its end sections.
    return (points: readonly IAutoMovieVector3[]): boolean => separate(
      points.map(local),
      0,
    );
  };
}
