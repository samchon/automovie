import type {
  IAutoMovieRigSolid,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ContactEdges } from "./ContactEdges";
import { boxEdges } from "./boxEdges";

/**
 * The edges of a solid in its own axes.
 *
 * @returns Null for ground, which has no size of its own.
 */
export function solidEdges(solid: IAutoMovieRigSolid): ContactEdges | null {
  switch (solid.kind) {
    case "terrain":
      return null;
    case "sphere":
      return boxEdges({
        x: 2 * solid.radius,
        y: 2 * solid.radius,
        z: 2 * solid.radius,
      });
    case "capsule":
      return boxEdges({
        x: 2 * solid.radius,
        y: 2 * (solid.halfLength + solid.radius),
        z: 2 * solid.radius,
      });
    case "cylinder":
      return boxEdges({
        x: 2 * solid.radius,
        y: 2 * solid.halfLength,
        z: 2 * solid.radius,
      });
    case "box":
      return boxEdges({
        x: 2 * solid.halfExtents.x,
        y: 2 * solid.halfExtents.y,
        z: 2 * solid.halfExtents.z,
      });
    case "hull":
      return boxEdges(
        spans(
          solid.points.length,
          (at, axis): number => solid.points[at]![AXES[axis]!],
        ),
      );
    case "mesh":
      return boxEdges(
        spans(
          solid.positions.length / 3,
          (at, axis): number => solid.positions[3 * at + axis]!,
        ),
      );
  }
}

const AXES: readonly (keyof IAutoMovieVector3)[] = ["x", "y", "z"];

/** The way from the least to the greatest place on each axis, or 0 of none. */
function spans(
  count: number,
  read: (at: number, axis: number) => number,
): IAutoMovieVector3 {
  const least: number[] = [Infinity, Infinity, Infinity];
  const greatest: number[] = [-Infinity, -Infinity, -Infinity];
  for (let at: number = 0; at < count; ++at)
    for (let axis: number = 0; axis < 3; ++axis) {
      const value: number = read(at, axis);
      if (value < least[axis]!) least[axis] = value;
      if (value > greatest[axis]!) greatest[axis] = value;
    }
  const [x, y, z] = greatest.map((value, axis): number =>
    Math.max(0, value - least[axis]!),
  );
  return { x: x!, y: y!, z: z! };
}
