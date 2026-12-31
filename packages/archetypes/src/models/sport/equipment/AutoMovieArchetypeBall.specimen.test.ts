import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeBall } from "./AutoMovieArchetypeBall";

test("A hollow specimen carries more inertia than solid stock of the same size", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const fixture = openPartFixture({
      shell: AutoMovieArchetypeBall.part({ diameter: 0.2, massKg: 1.5, hollow: true }),
      solid: AutoMovieArchetypeBall.part({ diameter: 0.2, massKg: 1.5, hollow: false }),
    });
    try {
      for (const [id, expected] of [["shell", 0.01], ["solid", 0.006]] as const) {
        const moments = requireArchetypeFixture(fixture.compiler.model.product(
          { type: "reference", target: "part-model", id }, { type: "moments" },
        ));
        const bodies = Object.values(moments);
        assert.equal(bodies.length, 1);
        const { x, y, z } = bodies[0]!.inertia;
        for (const moment of [x, y, z]) assertNear(moment, expected, id);
      }
    } finally {
      fixture.close();
    }
    for (const [kind, cover] of [
      ["basketball", "rubber"], ["tennis", "felt"], ["pool", "composite"],
    ] as const) {
      const product = readPartProducts(compiler, AutoMovieArchetypeBall.part({ kind }));
      assert.deepEqual(product.errors, []);
      assert.deepEqual(Object.values(product.solids!).flat().map(({ material }) => material), [cover]);
    }
  } finally {
    compiler.close();
  }
});
