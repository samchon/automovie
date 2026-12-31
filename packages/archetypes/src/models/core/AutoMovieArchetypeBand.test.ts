import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelBand, IAutoMovieModelFigures, IAutoMovieModelSource, IAutoMovieModelValue } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";
import { AutoMovieArchetypeDraw } from "../../primitives/assembly/AutoMovieArchetypeDraw";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function publish(
  length: IAutoMovieModelBand | IAutoMovieModelValue | IAutoMovieModelFigures<"length">,
  stated?: number,
) {
  return compiler.model.compile({
    type: "model",
    id: "block",
    name: "block",
    draw: { family: "block", seed: 1, units: { length: "m" }, bands: { length }, fixed: { length: stated } },
    parts: [{
      id: "block",
      shape: { type: "box", width: { dimension: "length" }, height: 1, depth: 1 },
      color: "#975632",
    }],
    connections: [{ parent: { part: null }, child: { part: "block" } }],
    physics: null,
  });
}

const PAGE: IAutoMovieModelSource = { type: "web", title: "A maker's page", address: "https://example.com/block", reads: "50 cm" };
const GUESS: IAutoMovieModelSource = { type: "estimate", reason: "no block was measured" };

test("a published size holds until the author states another, which is no fault", () => {
  const fixed = AutoMovieArchetypeDraw.value("m", 0.5, PAGE);
  const { model } = requireArchetypeFixture(publish(fixed));
  assert.equal(model.dimensions.length, 0.5);
  assert.deepEqual(model.provenance.bands.length, {
    minimum: 0.5, maximum: 0.5, unit: "m", source: PAGE,
  });
  const own = publish(fixed, 0.8);
  assert.equal(requireArchetypeFixture(own).model.dimensions.length, 0.8);
  assert.deepEqual((own.warnings ?? []).filter(({ reason }) => reason.includes("maker")), []);
  assert.ok(requireDrawnFaults(publish(fixed, -1)).some(({ reason }) => reason.includes("A maker's page: 50 cm")));
});

test("a band keeps the unit its author names", () => {
  const { model } = requireArchetypeFixture(compiler.model.compile({
    type: "model",
    id: "block",
    name: "block",
    draw: {
      family: "block", seed: 1, units: { mass: "kg" },
      bands: { mass: AutoMovieArchetypeDraw.value("kg", 2, GUESS) },
    },
    parts: [{ id: "block", shape: { type: "box", width: 1, height: 1, depth: 1 }, color: "#975632" }],
    connections: [{ parent: { part: null }, child: { part: "block" } }],
    physics: { mass: { dimension: "mass" }, material: "composite", acoustic: "wood" },
  }));
  assert.equal(model.properties?.mass, 2);
  assert.deepEqual(model.provenance.bands.mass, {
    minimum: 2, maximum: 2, unit: "kg", source: GUESS,
  });
});

test("the compiler reports reversed measurements", () => {
  for (const band of [
    AutoMovieArchetypeDraw.band("m", 2, 1, GUESS),
    AutoMovieArchetypeDraw.band("m", 2, 1, GUESS),
  ]) {
    assert.deepEqual(band, { minimum: 2, maximum: 1, unit: "m", source: GUESS });
    const result = publish(band);
    const faults = requireDrawnFaults(result);
    assert.ok(faults.some(({ path }) => path.includes("length")));
  }
});

test("spans observed lengths, skips missing lengths and accepts enclosing bounds", () => {
  const rows = { a: { length: 1.2 }, b: {}, c: { length: 1.6 }, d: {} };
  for (const bounds of [{}, { least: 1, most: 2 }]) {
    const figures: IAutoMovieModelFigures<"length"> = AutoMovieArchetypeDraw.across(rows, "length", PAGE, bounds);
    assert.deepEqual(requireArchetypeFixture(publish(figures)).model.provenance.bands.length, {
      minimum: bounds.least ?? 1.2, maximum: bounds.most ?? 1.6, unit: "m", source: PAGE,
    });
  }
  requireDrawnFaults(publish(AutoMovieArchetypeDraw.across(rows, "length", GUESS, { least: 1.5 })));
  requireDrawnFaults(publish(AutoMovieArchetypeDraw.across({}, "length", GUESS)));
});

test("publishes measured ranges and cites the source of an outlying length", () => {
  const band = AutoMovieArchetypeDraw.band("m", 0.4, 0.6, PAGE);
  const own = publish(band, 0.8);
  const { model } = requireArchetypeFixture(own);
  assert.equal(model.dimensions.length, 0.8);
  assert.deepEqual(model.provenance.bands.length, {
    minimum: 0.4, maximum: 0.6, unit: "m", source: PAGE,
  });
  assert.ok(own.warnings?.some(({ reason }) => reason.includes("A maker's page: 50 cm")));

  const block = requireArchetypeFixture(compiler.model.compile({
    type: "model",
    id: "weighed-block",
    name: "block",
    draw: {
      family: "block", seed: 1, units: { mass: "kg" },
      bands: { mass: AutoMovieArchetypeDraw.band("kg", 2, 4, GUESS) },
      fixed: { mass: 3 },
    },
    parts: [{ id: "block", shape: { type: "box", width: 1, height: 1, depth: 1 }, color: "#975632" }],
    connections: [{ parent: { part: null }, child: { part: "block" } }],
    physics: { mass: { dimension: "mass" }, material: "composite", acoustic: "wood" },
  })).model;
  assert.equal(block.properties?.mass, 3);
  assert.deepEqual(block.provenance.bands.mass, {
    minimum: 2, maximum: 4, unit: "kg", source: GUESS,
  });
});
