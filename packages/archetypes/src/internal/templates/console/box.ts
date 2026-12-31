import type { M } from "./M";
import type { MaterialKind } from "./MaterialKind";
import type { Point } from "./Point";
import type { Solid } from "./Solid";

/** Box corners converted to centre and size, without evaluating the measures. */
export function box(
  material: MaterialKind,
  size: readonly [M, M, M],
  at: Point,
  options: Partial<Omit<Solid, "shape" | "material" | "at">> = {},
): Solid {
  return {
    ...options,
    material,
    at,
    shape: { type: "box", width: size[0], height: size[1], depth: size[2] },
  };
}
