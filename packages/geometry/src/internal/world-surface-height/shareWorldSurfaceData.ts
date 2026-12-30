import type { IAutoMovieWorldSurface } from "@automovie/interface";

import { preparePlanRing } from "../space-footprint/preparePlanRing";
import { prepareSurfaceGroundSample } from "../surface-ground/prepareSurfaceGroundSample";

/** Share geometry within a world reading, preserving each subset's own order. */
export function shareWorldSurfaceData() {
  const ruleOf = prepareSurfaceGroundSample();
  const rings = new Map<
    IAutoMovieWorldSurface["polygon"],
    ReturnType<typeof preparePlanRing>
  >();
  return (surface: IAutoMovieWorldSurface, index: number) => {
    const { polygon } = surface;
    let ring = rings.get(polygon);
    if (ring === undefined) {
      ring = preparePlanRing(polygon.map(({ x, z }) => ({ x, y: z })), index, true);
      rings.set(polygon, ring);
    }
    const { bounds, place } = ring;
    return {
      bounds: bounds.index === index ? bounds : { ...bounds, index },
      place,
      rule: ruleOf(surface),
    };
  };
}
