import type { M } from "./M";
import type { MaterialKind } from "./MaterialKind";
import type { Point } from "./Point";
import type { Solid } from "./Solid";

/** Straight round or hollow tube starting at `at` along its turned +Y. */
export function tube(
  material: MaterialKind,
  radii: readonly [M, M],
  length: M,
  at: Point,
  options: Partial<Omit<Solid, "shape" | "material" | "at">> = {},
): Solid {
  const [outer, inner] = radii;
  return {
    ...options,
    material,
    at,
    shape: {
      type: "tube",
      stations: [
        { y: 0, outer, inner },
        { y: length, outer, inner },
      ],
    },
  };
}
