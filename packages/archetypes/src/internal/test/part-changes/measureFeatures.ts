import { AutoMovieGeometryPhysics } from "@automovie/geometry";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { IPartProducts } from "./IPartProducts";

const AT_REST: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/**
 * How large each solid of a thing is, and which one stands at a place.
 *
 * @param nameOf The name under which a solid is asked for.
 */
export function measureFeatures(
  { solids }: IPartProducts,
  nameOf: (id: string) => string,
): {
  /** Longest edge of the bounds of the named solids, metres; 0 where there is none. */
  readonly of: (ids: readonly string[]) => number;

  /** The same of the solid nearest to a place, and of the smallest where several are. */
  readonly at: (place: IAutoMovieVector3) => number;
} {
  const boxes = new Map(
    Object.entries(solids ?? {}).map(([id, shapes]) => [
      nameOf(id),
      shapes.map((shape) => AutoMovieGeometryPhysics.preparePhysicalShapeBounds(shape)(AT_REST)),
    ]),
  );
  const AXES = ["x", "y", "z"] as const;
  const of = (ids: readonly string[]): number => {
    const own = ids.flatMap((id) => boxes.get(id) ?? []);
    if (own.length === 0) return 0;
    return Math.max(...AXES.map((axis) =>
      Math.max(...own.map(({ max }) => max[axis])) - Math.min(...own.map(({ min }) => min[axis])),
    ));
  };
  return {
    of,
    at: (place) => {
      let nearest: number = Infinity;
      let size: number = 0;
      for (const [id, own] of boxes) {
        const away = Math.min(...own.map(({ min, max }) => Math.hypot(...AXES.map((axis) =>
          Math.max(min[axis] - place[axis], 0, place[axis] - max[axis]),
        ))));
        const extent = of([id]);
        if (away > nearest || (away === nearest && extent >= size)) continue;
        nearest = away;
        size = extent;
      }
      return size;
    },
  };
}
