import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { OBSTACLE_INPUTS } from "../../../executable/cases/internal/OBSTACLE_INPUTS";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeCrosstie } from "./AutoMovieArchetypeCrosstie";
import { AutoMovieArchetypeCrowdBarrier } from "./AutoMovieArchetypeCrowdBarrier";
import { AutoMovieArchetypeJerseyBarrier } from "./AutoMovieArchetypeJerseyBarrier";
import { AutoMovieArchetypeObstacle } from "./AutoMovieArchetypeObstacle";
import { AutoMovieArchetypeRopeStanchions } from "./AutoMovieArchetypeRopeStanchions";
import { AutoMovieArchetypeSandbag } from "./AutoMovieArchetypeSandbag";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function own(kind: AutoMovieArchetypeObstacle.Kind, seed: number) {
  const location = { file: "src/models/architecture/structure/AutoMovieArchetypeObstacle.test.ts", line: 19, column: 3 };
  switch (kind) {
    case "crosstie": return AutoMovieArchetypeCrosstie.create({ location, ...OBSTACLE_INPUTS.crosstie }, seed);
    case "sandbag": return AutoMovieArchetypeSandbag.create({ location, ...OBSTACLE_INPUTS.sandbag }, seed);
    case "jerseyBarrier": return AutoMovieArchetypeJerseyBarrier.create({ location }, seed);
    case "crowdBarrier": return AutoMovieArchetypeCrowdBarrier.create({ location, ...OBSTACLE_INPUTS.crowdBarrier }, seed);
    case "ropeAndPosts": return AutoMovieArchetypeRopeStanchions.create({ location, ...OBSTACLE_INPUTS.ropeAndPosts }, seed);
  }
}

function body(declaration: IAutoMovieModelDeclaration) {
  const publication = requireArchetypeFixture(compiler.model.compile(declaration));
  return {
    model: publication.model,
    body: requireArchetypeFixture(compiler.model.product(publication, { type: "body" })),
    bounds: requireArchetypeFixture(compiler.model.product(publication, { type: "restExtent" })),
  };
}

test("each saved obstacle reproduces the physical model of its own producer", () => {
  for (const kind of AutoMovieArchetypeObstacle.KINDS)
    for (const seed of [1, 7]) {
      const chosen = AutoMovieArchetypeObstacle.create({
        location: { file: "src/models/architecture/structure/AutoMovieArchetypeObstacle.test.ts", line: 40, column: 22 },
        kind, ...OBSTACLE_INPUTS[kind],
      }, seed);
      assert.deepEqual(body(chosen), body(own(kind, seed)), `${kind}@${seed}`);
    }
});

test("reports a foreign dimension and a missing mass independently", () => {
  const built = compiler.model.compile(AutoMovieArchetypeObstacle.create({
    location: { file: "src/models/architecture/structure/AutoMovieArchetypeObstacle.test.ts", line: 49, column: 40 },
    kind: "sandbag", ropeDiameter: 0.03,
  }, 1));
  const faults = requireDrawnFaults(built);
  for (const id of ["ropeDiameter", "mass"])
    assert.ok(faults.some(({ segments }) => segments.includes(id)), id);
});
