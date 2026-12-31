import type { MaterialKind } from "./MaterialKind";
import type { Point } from "./Point";
import type { Solid } from "./Solid";
import { box } from "./box";
import { minus } from "./minus";
import { plus } from "./plus";
import { times } from "./times";

/** Box by two opposite corners in the enclosing frame. */
export function block(
  material: MaterialKind,
  low: Point,
  high: Point,
  options: Partial<Omit<Solid, "shape" | "material" | "at">> = {},
): Solid {
  return box(
    material,
    [minus(high[0], low[0]), minus(high[1], low[1]), minus(high[2], low[2])],
    [times(0.5, plus(low[0], high[0])), times(0.5, plus(low[1], high[1])), times(0.5, plus(low[2], high[2]))],
    options,
  );
}
