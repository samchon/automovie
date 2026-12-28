import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";

import { readObjects } from "./readObjects";

/**
 * Check that an object of its reference sizes has its reference mass by its matter alone, to a
 * hundredth.
 *
 * @param part The object with one reference size stated, so that it weighs by its matter.
 * @param kg The reference mass, kilograms.
 */
export function assertMatterMass(part: IAutoMoviePartAssembly, kg: number): void {
  assert.equal(part.totalKg, undefined);
  readObjects({ object: part }, ({ weigh }) => {
    const { mass } = weigh("object");
    assert.ok(Math.abs(mass - kg) <= 0.01 * kg, `${mass} kg`);
  });
}
