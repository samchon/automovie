import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelBand, IAutoMovieModelFigures } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeBand } from "./AutoMovieArchetypeBand";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function publish(length: IAutoMovieModelBand | IAutoMovieModelFigures<"length">) {
  return compiler.model.compile({
    type: "model",
    id: "block",
    location: { file: "src/models/core/AutoMovieArchetypeBand.test.ts", line: 13, column: 10 },
    name: "block",
    draw: { family: "block", seed: 1, units: { length: "m" }, bands: { length } },
    parts: [{
      id: "block",
      shape: { type: "box", width: { dimension: "length" }, height: 1, depth: 1 },
      color: "#975632",
    }],
    connections: [{ parent: { part: null }, child: { part: "block" } }],
    physics: null,
  });
}

test("the compiler preserves the unit and source of a fixed band", () => {
  const fixed = AutoMovieArchetypeBand.metres(0.5, 0.5, "a fixed value");
  const { model } = requireArchetypeFixture(publish(fixed));
  assert.equal(model.dimensions.length, 0.5);
  assert.deepEqual(model.provenance.bands.length, {
    minimum: 0.5, maximum: 0.5, unit: "m", source: "a fixed value",
  });
});

test("a band keeps the unit its author names", () => {
  const { model } = requireArchetypeFixture(compiler.model.compile({
    type: "model",
    id: "block",
    location: { file: "src/models/core/AutoMovieArchetypeBand.test.ts", line: 38, column: 10 },
    name: "block",
    draw: {
      family: "block", seed: 1, units: { mass: "kg" },
      bands: { mass: AutoMovieArchetypeBand.of("kg", 2, 2, "a weighed block") },
    },
    parts: [{ id: "block", shape: { type: "box", width: 1, height: 1, depth: 1 }, color: "#975632" }],
    connections: [{ parent: { part: null }, child: { part: "block" } }],
    physics: { mass: { dimension: "mass" }, material: "composite", acoustic: "wood" },
  }));
  assert.equal(model.properties?.mass, 2);
  assert.deepEqual(model.provenance.bands.mass, {
    minimum: 2, maximum: 2, unit: "kg", source: "a weighed block",
  });
});

test("the compiler reports reversed and provisional measurements", () => {
  for (const band of [
    AutoMovieArchetypeBand.of("m", 2, 1, "reversed"),
    AutoMovieArchetypeBand.metres(2, 1, "reversed"),
    AutoMovieArchetypeBand.metres(1, 2, "unsupported estimate", true),
  ]) {
    const result = publish(band);
    const faults = requireDrawnFaults(result);
    assert.ok(faults.some(({ path }) => path.includes("length")));
  }
});

test("spans observed lengths, skips missing lengths and accepts enclosing bounds", () => {
  const rows = { a: { length: 1.2 }, b: {}, c: { length: 1.6 }, d: {} };
  for (const bounds of [{}, { least: 1, most: 2 }]) {
    const figures = AutoMovieArchetypeBand.across(rows, "length", "read rows", bounds);
    assert.deepEqual(requireArchetypeFixture(publish(figures)).model.provenance.bands.length, {
      minimum: bounds.least ?? 1.2, maximum: bounds.most ?? 1.6, unit: "m", source: "read rows",
    });
  }
  requireDrawnFaults(publish(AutoMovieArchetypeBand.across(rows, "length", "excluded", { least: 1.5 })));
  requireDrawnFaults(publish(AutoMovieArchetypeBand.across({}, "length", "empty")));
});
