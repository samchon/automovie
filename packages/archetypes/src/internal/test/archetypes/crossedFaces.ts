import type {
  IAutoMovieModelDeclaration,
  IAutoMovieVector3,
} from "@automovie/interface";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../seeded-parameters/requireArchetypeFixture";

/**
 * How many faces of the named parts a straight line passes: two for each convex
 * solid on its way, none beside.
 *
 * A concave outline is built of triangular prisms, whose shared walls count
 * too. A line along the extrusion passes one prism alone, unless it runs in a
 * shared wall, where no count exists.
 *
 * @returns A counter over one compiled model.
 */
export function crossedFaces(
  declaration: IAutoMovieModelDeclaration,
): (
  parts: readonly string[],
  from: Partial<IAutoMovieVector3>,
  to: Partial<IAutoMovieVector3>,
) => number {
  const publication = requireArchetypeFixture(compiler.model.compile(declaration));
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, { tables: ["crossings"], sites: [] }),
  );
  return (parts, from, to) =>
    requireArchetypeFixture(
      reader.read({
        type: "crossings",
        state: {},
        parts,
        from: { at: from },
        to: { at: to },
      }),
    ).count;
}
