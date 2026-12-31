import type { M } from "./M";
import type { MaterialKind } from "./MaterialKind";
import type { Point } from "./Point";
import type { Solid } from "./Solid";

/** A ball solid. */
export function ball(
  material: MaterialKind,
  radius: M,
  at: Point,
  options: Partial<Omit<Solid, "shape" | "material" | "at">> = {},
): Solid {
  return { ...options, material, at, shape: { type: "sphere", radius } };
}
