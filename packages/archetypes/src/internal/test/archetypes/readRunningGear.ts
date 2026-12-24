import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelProducts, IAutoMovieModelPublication } from "@automovie/interface";
import assert from "node:assert/strict";

import { requireArchetypeFixture } from "../../seeded-parameters/requireArchetypeFixture";

/** Read the running gear of a compiled model that has one. */
export function readRunningGear(
  compiler: Pick<AutoMovieCompiler, "model">,
  publication: IAutoMovieModelPublication,
): NonNullable<IAutoMovieModelProducts["runningGear"]> {
  const gear: IAutoMovieModelProducts["runningGear"] | null = requireArchetypeFixture(
    compiler.model.product(publication, { type: "runningGear" }),
  );
  assert.ok(gear !== null, `${publication.model.name} has no running gear`);
  return gear;
}
