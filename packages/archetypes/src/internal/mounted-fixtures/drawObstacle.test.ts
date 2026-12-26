import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";
import { AutoMovieArchetypeCrosstie } from "../../models/architecture/structure/AutoMovieArchetypeCrosstie";
import { AutoMovieArchetypeJerseyBarrier } from "../../models/architecture/structure/AutoMovieArchetypeJerseyBarrier";
import { AutoMovieArchetypeSandbag } from "../../models/architecture/structure/AutoMovieArchetypeSandbag";
import { assertArchetypeFault } from "../test/archetypes/assertArchetypeFault";
import { requireArchetypeFixture } from "../test/archetypes/requireArchetypeFixture";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function body(declaration: IAutoMovieModelDeclaration) {
  const publication = requireArchetypeFixture(compiler.model.compile(declaration));
  return {
    model: publication.model,
    body: requireArchetypeFixture(compiler.model.product(publication, { type: "body" })),
    bounds: requireArchetypeFixture(compiler.model.product(publication, { type: "restExtent" })),
  };
}

test("saws a crosstie to its author's own section and length", () => {
  const { bounds } = body(
    AutoMovieArchetypeCrosstie.create({
      mass: 90,
      height: 0.2,
      width: 0.24,
      length: 2.6,
    }),
  );
  const span = (axis: "x" | "y" | "z"): number => bounds.max[axis] - bounds.min[axis];
  for (const [axis, size] of [
    ["x", 2.6],
    ["y", 0.2],
    ["z", 0.24],
  ] as const)
    assert.ok(Math.abs(span(axis) - size) <= 1e-12, `${axis} ${span(axis)}`);
});

test("casts a barrier to its author's own size and reports one whose faces do not fit", () => {
  const barrier = (size: { height: number; width: number }) =>
    AutoMovieArchetypeJerseyBarrier.create({ ...size }, 1);
  const { bounds } = body(barrier({ height: 1.1, width: 0.7 }));
  assert.ok(Math.abs(bounds.max.y - bounds.min.y - 1.1) <= 1e-12);
  assertArchetypeFault(barrier({ height: 0.3, width: 0.7 }), /upper faces rise/);
  assertArchetypeFault(
    barrier({ height: 1.1, width: 0.3 }),
    /lower faces end before they meet/,
  );
});

test("reports a missing mass on a sandbag", () => {
  const built = compiler.model.compile(AutoMovieArchetypeSandbag.create({}, 1));
  const faults = requireDrawnFaults(built);
  assert.ok(faults.some(({ segments }) => segments.includes("mass")));
});
