import type { IAutoMovieModelPublication } from "@automovie/interface";
import assert from "node:assert/strict";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { publishedParts } from "../../../executable/cases/internal/publishedParts";

/**
 * The mass of one authored part, summed over the convex cells that the model
 * publishes it as.
 *
 * @returns Kilograms.
 */
export function partMass(
  publication: IAutoMovieModelPublication,
  part: string,
): number {
  return publishedParts({ compiler: archetypeFamilyCompiler, publication }, part).reduce((sum, id) => {
    const mass: number | undefined = publication.model.masses[id];
    assert.ok(mass !== undefined, `${id} has a mass`);
    return sum + mass;
  }, 0);
}
