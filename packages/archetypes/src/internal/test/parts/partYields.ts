import type { IAutoMovieModelYield, IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypePart as A } from "../../../models/core/AutoMovieArchetypePart";
import { requireArchetypeFixture } from "../archetypes/requireArchetypeFixture";

/** Read the material laws and their attachments after assembling a public part. */
export function partYields(
  part: IAutoMoviePartAssembly,
  member?: string,
): Readonly<Record<string, IAutoMovieModelYield>> {
  const { parts, yields } = requireArchetypeFixture(
    archetypeFamilyCompiler.model.compile(A.model("sample", A.use(part))),
  ).model;
  if (member !== undefined) {
    const cells = parts.map(({ id }) => id).filter((id) => id.startsWith(`${member}:`));
    assert.ok(cells.length > 0, `No compiled cells for ${member}`);
    assert.deepEqual(Object.keys(yields).sort(), cells.sort());
  }
  return yields;
}
