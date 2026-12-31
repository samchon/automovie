import type { M } from "./M";
import type { MaterialKind } from "./MaterialKind";
import type { Point } from "./Point";
import type { Solid } from "./Solid";

/** Round rod between two points. */
export function rod(
  material: MaterialKind,
  radii: readonly [M, M],
  from: Point,
  to: Point,
  options: Partial<Omit<Solid, "shape" | "material" | "at">> = {},
): Solid {
  const [outer, inner] = radii;
  const end = { outer, inner };
  return {
    ...options,
    material,
    at: [0, 0, 0],
    shape: {
      type: "strut",
      from: { part: null, offset: { x: from[0], y: from[1], z: from[2] } },
      to: { part: null, offset: { x: to[0], y: to[1], z: to[2] } },
      wall: { from: end, to: end },
    },
  };
}
