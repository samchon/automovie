import type { IAutoMovieModelElement } from "@automovie/interface";

import type { IBoxRow } from "./IBoxRow";

/** A box stated by where it begins and ends on each of the model's axes. */
export function boxBetween(
  id: string,
  x: readonly [number, number],
  y: readonly [number, number],
  z: readonly [number, number],
  look: Omit<IAutoMovieModelElement, "id" | "shape">,
): IBoxRow {
  return {
    id,
    size: [x[1] - x[0], y[1] - y[0], z[1] - z[0]],
    on: { part: null, offset: { x: x[0], y: y[0], z: z[0] } },
    by: { x: "min", y: "min", z: "min" },
    ...look,
  };
}
