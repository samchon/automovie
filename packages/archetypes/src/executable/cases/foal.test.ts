import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { EQUID_INPUTS } from "./internal/EQUID_INPUTS";
import { AutoMovieArchetypeFoal } from "../../models/animals/equine/AutoMovieArchetypeFoal";
import { requireDrawnFaults } from "./internal/requireDrawnFaults";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function compile(age: number, withersHeight: number, girth: number, mass: number) {
  return compiler.model.compile(AutoMovieArchetypeFoal.create({
    ...EQUID_INPUTS.foal, age, withersHeight, girth, mass,
  }, 3));
}

test("uses the supplied size at each age without extrapolating mature proportions", () => {
  // Semina Ciências Agrárias 47(1), 2026, Table 6. Male means at birth
  // and months one through three. Days are test labels within the age band.
  let previous = 0;
  for (const [age, withersHeight, girth, mass] of [
    [0, 0.9235, 0.7504, 34.31],
    [30, 1.0642, 1.0121, 85.83],
    [60, 1.1006, 1.0754, 103.27],
    [90, 1.1433, 1.1475, 120],
  ] as const) {
    const publication = requireArchetypeFixture(compile(age, withersHeight, girth, mass));
    const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
      tables: ["extent"], sites: [],
    }));
    const { min, max } = requireArchetypeFixture(reader.read({
      type: "extent", parts: null, state: {}, along: { x: 0, y: 1, z: 0 },
    }));
    assert.ok(max - min > previous);
    previous = max - min;
    assert.ok(Math.abs(publication.model.properties!.mass - mass) < 1e-9);
  }
});

test("takes the measured sizes of its age and reports an age nobody measured", () => {
  const { withersHeight: _height, girth: _girth, mass: _mass, ...bare } = EQUID_INPUTS.foal;
  assert.ok(_height > 0 && _girth > 0 && _mass > 0);
  for (const measure of AutoMovieArchetypeFoal.MEASURES) {
    const { model } = requireArchetypeFixture(
      compiler.model.compile(AutoMovieArchetypeFoal.create({ ...bare, age: measure.age })),
    );
    assert.equal(model.dimensions.withersHeight, measure.withersHeight);
    assert.equal(model.dimensions.girth, measure.girth);
    assert.ok(Math.abs(model.properties!.mass - measure.mass) < 1e-9);
  }
  const between = compiler.model.compile(AutoMovieArchetypeFoal.create({ ...bare, age: 45 }));
  const faults = requireDrawnFaults(between);
  assert.ok(faults.some(({ segments }) => segments.includes("age")));
});

test("accepts both age boundaries without changing the same specimen", () => {
  const { withersHeight, girth, mass } = EQUID_INPUTS.foal;
  const birth = requireArchetypeFixture(compile(0, withersHeight, girth, mass));
  const weaned = requireArchetypeFixture(compile(AutoMovieArchetypeFoal.WEANING, withersHeight, girth, mass));
  assert.deepEqual(weaned.model.parts, birth.model.parts);
  for (const age of [-1, AutoMovieArchetypeFoal.WEANING + 1]) {
    const result = compile(age, withersHeight, girth, mass);
    const faults = requireDrawnFaults(result);
    assert.ok(faults.some(({ segments }) => segments.includes("age")));
  }
});
