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
import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";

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

const LOCATION = {
  file: "src/models/architecture/structure/AutoMovieArchetypeObstacle.test.ts", line: 51, column: 7,
} as const;

test("saws a crosstie to its author's own section and length", () => {
  const { bounds } = body(AutoMovieArchetypeCrosstie.create({
    location: LOCATION, mass: 90, height: 0.2, width: 0.24, length: 2.6,
  }));
  const span = (axis: "x" | "y" | "z"): number => bounds.max[axis] - bounds.min[axis];
  for (const [axis, size] of [["x", 2.6], ["y", 0.2], ["z", 0.24]] as const)
    assert.ok(Math.abs(span(axis) - size) <= 1e-12, `${axis} ${span(axis)}`);
});

test("casts a barrier to its author's own size and reports one whose faces do not fit", () => {
  const barrier = (size: { height: number; width: number }) =>
    AutoMovieArchetypeJerseyBarrier.create({ location: LOCATION, ...size }, 1);
  const { bounds } = body(barrier({ height: 1.1, width: 0.7 }));
  assert.ok(Math.abs(bounds.max.y - bounds.min.y - 1.1) <= 1e-12);
  assertArchetypeFault(barrier({ height: 0.3, width: 0.7 }), /upper faces rise/);
  assertArchetypeFault(barrier({ height: 1.1, width: 0.3 }), /lower faces end before they meet/);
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
