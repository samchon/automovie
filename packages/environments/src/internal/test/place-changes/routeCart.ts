import type { IAutoMovieRoutePlan } from "@automovie/interface";

/** A level load with a square footprint. Both arguments are half-extents in metres. */
export function routeCart(halfWidth: number, halfHeight: number): IAutoMovieRoutePlan.IBody {
  return {
    shapes: [{
      kind: "box", id: "cart", material: "wood",
      halfExtents: { x: halfWidth, y: halfHeight, z: halfWidth },
      transform: {
        position: { x: 0, y: halfHeight, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    }],
    contacts: [{ x: 0, z: 0 }],
    slope: 0, step: 0, gap: 0, turning: { radius: 0, courses: [0] },
  };
}
