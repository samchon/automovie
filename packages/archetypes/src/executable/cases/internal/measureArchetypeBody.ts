import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelPublication } from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";

/** Compare physical outputs independently of draw provenance and source location. */
export function measureArchetypeBody(
  compiler: Pick<AutoMovieCompiler, "model">,
  publication: IAutoMovieModelPublication,
  consumers?: (compiler: Pick<AutoMovieCompiler, "model">, publication: IAutoMovieModelPublication) => unknown,
): string {
  const { model } = publication;
  const bounds = requireArchetypeFixture(compiler.model.product(publication, { type: "restExtent" }));
  const body = requireArchetypeFixture(compiler.model.product(publication, { type: "body" }));
  return JSON.stringify([
    bounds,
    body,
    model.properties,
    model.affordances,
    model.parts,
    consumers?.(compiler, publication) ?? null,
  ]);
}
