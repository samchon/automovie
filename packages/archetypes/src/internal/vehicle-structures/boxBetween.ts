import type { IAutoMovieModelElement } from "@automovie/interface";

import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import type { IBoxRow } from "./IBoxRow";

/** A box stated by where it begins and ends on each of the model's axes. */
export function boxBetween(
  id: string,
  x: readonly [number, number],
  y: readonly [number, number],
  z: readonly [number, number],
  look: Omit<IAutoMovieModelElement, "id" | "shape">,
): IBoxRow {
  const span = ([low, high]: readonly [number, number]): number =>
    sumArchetypeTerms([1, high], [-1, low]);
  return {
    id,
    size: [span(x), span(y), span(z)],
    on: { part: null, offset: { x: x[0], y: y[0], z: z[0] } },
    by: { x: "min", y: "min", z: "min" },
    ...look,
  };
}
