import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IPlaceShape } from "./IPlaceShape";
import type { IPlanePoint } from "./IPlanePoint";
import type { ITakenPlace } from "./ITakenPlace";
import { borderShapes } from "./borderShapes";

const ORIGIN: IPlanePoint = { x: 0, z: 0 };

const hull: ReturnType<typeof AutoMovieGeometryMath.prepareConvexHull2D> = AutoMovieGeometryMath.prepareConvexHull2D();

/**
 * The convex areas in which the origin of an end may not lie, so that it covers nothing that stands
 * there. Each is given by the lines around it.
 *
 * Two convex outlines cover each other exactly while the way from one origin to the other lies inside
 * the sum of the one and the other turned by half a turn. A point on a point has no such area.
 *
 * @param parts Convex parts of the end from its own origin, in the axes of the ground.
 */
export function takenShapes(
  taken: readonly ITakenPlace[],
  parts: readonly (readonly IPlanePoint[])[],
): readonly (readonly IPlaceShape[])[] {
  return taken.flatMap(({ outline, by }) =>
    parts.flatMap((part): readonly (readonly IPlaceShape[])[] => {
      const area: readonly IPlanePoint[] = hull(
        outline.flatMap((corner) =>
          part.map(({ x, z }) => ({ x: corner.x - x, y: 0, z: corner.z - z })),
        ),
      );
      return area.length > 2 ? [borderShapes(area, [ORIGIN], by)] : [];
    }),
  );
}
