import type {
  IAutoMovieModelDeclaration,
  IAutoMovieVector3,
} from "@automovie/interface";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../seeded-parameters/requireArchetypeFixture";

/**
 * How many outer faces of the named parts a straight line passes, which is two
 * for each solid on its way: four through the wall of a hollow, none beside.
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
