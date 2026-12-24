import type { IAutoMovieRig } from "@automovie/interface";

/**
 * A pole on a hinge with a square cloth of four triangles around its middle and a cord of
 * three pieces. `spot` lies on one point of the cloth, `patch` inside its first triangle and
 * `knot` on a point of the cord.
 */
export const CLOTHED_RIG: IAutoMovieRig = {
  type: "rig",
  id: "banner",
  location: { file: "rigs.ts", line: 9, column: 1 },
  materials: [{ id: "linen", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
  links: [{ id: "base", mass: null, solids: [] }, { id: "pole", mass: null, solids: [] }],
  joints: [{
    id: "sway", parent: "base", child: "pole", frame: { position: { x: 0.2, y: 0.5, z: -0.1 }, rotation: { x: 0, y: 0.6, z: 0, w: 0.8 } },
    motion: { type: "axes", axes: [{ id: "sway", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: null, rest: 0 }] },
  }],
  loose: [
    {
      type: "sheet", id: "cloth", material: "linen", damping: 0, fixed: [], thickness: 0.001, density: 0.3, stretch: 100, shear: 40, bend: 0,
      rest: Float64Array.of(0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0.5, 0.25, 0.5), triangles: Uint32Array.of(0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4),
    },
    {
      type: "cord", id: "rope", material: "linen", damping: 0, fixed: [], closed: false, radius: 0.005, density: 0.1, stretch: null, bend: 0, twist: 0,
      rest: Float64Array.of(0, 0, 0, 0, -0.2, 0, 0, -0.4, 0, 0, -0.6, 0),
    },
  ],
  sites: [
    { id: "spot", on: { type: "loose", id: "cloth", points: [{ index: 4, weight: 1 }] }, surface: { type: "point" } },
    { id: "patch", on: { type: "loose", id: "cloth", points: [{ index: 0, weight: 0.5 }, { index: 1, weight: 0.25 }, { index: 4, weight: 0.25 }] }, surface: { type: "point" } },
    { id: "knot", on: { type: "loose", id: "rope", points: [{ index: 1, weight: 1 }] }, surface: { type: "point" } },
  ],
};
