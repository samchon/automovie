import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { AutoMovieArchetypePart as Part } from "../../../models/core/AutoMovieArchetypePart";
import { openPartFixture } from "./openPartFixture";
import { requireArchetypeFixture } from "./requireArchetypeFixture";

/** Drawing a measurement must preserve the literal specimen's public places, mass and joints. */
export function assertBoundPart(
  unit: AutoMovieModelUnit,
  value: number,
  make: (size: IAutoMovieModelDeclaration.IBind<number, string>) => IAutoMoviePartAssembly,
): void {
  const fixture = openPartFixture({
    literal: make(value),
    bound: Part.use(make({ dimension: "chosen" }), {
      draw: { family: "chosenMeasure", units: { chosen: unit }, fixed: { chosen: value } },
    }),
  });
  try {
    const read = (id: string) => {
      const source = { target: "part-model", id } as const;
      return {
        sites: fixture.sites(id),
        size: fixture.extent(id),
        weight: fixture.weigh(id),
        joints: requireArchetypeFixture(fixture.compiler.model.product(source, { type: "joints" })),
      };
    };
    const expected = read("literal");
    assert.deepEqual(read("bound"), expected);
  } finally {
    fixture.close();
  }
}
