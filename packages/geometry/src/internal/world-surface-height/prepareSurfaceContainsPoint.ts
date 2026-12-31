import type {
  AutoMovieRingPlacement,
  IAutoMovieGroundQueryPoint,
} from "@automovie/interface";

import { preparePlanRing } from "../space-footprint/preparePlanRing";

/**
 * Prepare whether an XZ point lies on a world surface's footprint, its edge
 * included.
 *
 * The footprint is an implicitly closed ring in plan. A point as close
 * to an edge as a mesh of the ring welds is on the surface, because the edge of a floor is still floor;
 * otherwise the even-odd ray-crossing rule decides. The answer is exact for a
 * simple ring and arbitrary for a self-crossing one, and an empty ring contains
 * nothing. Height is not consulted.
 * Parameter polygon: World surface footprint in XZ.
 * Parameter includeBoundary: False for a hole, whose rim still bears weight.
 * Returns: A reader of whether a plan position in world metres is inside or on
 * the footprint.
 */
export function prepareSurfaceContainsPoint(
  polygon: readonly IAutoMovieGroundQueryPoint[],
  includeBoundary: boolean = true,
): (point: IAutoMovieGroundQueryPoint) => boolean {
  const { place }: ReturnType<typeof preparePlanRing> = preparePlanRing(
    polygon.map(({ x, z }) => ({ x, y: z })), 0, true,
  );
  return ({ x, z }: IAutoMovieGroundQueryPoint): boolean => {
    const found: AutoMovieRingPlacement = place(x, z);
    return found === "boundary" ? includeBoundary : found === "inside";
  };
}
