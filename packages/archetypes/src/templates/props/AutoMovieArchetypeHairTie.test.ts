import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeHairTie } from "./AutoMovieArchetypeHairTie";

test.each(AutoMovieArchetypeHairTie.CHOICES.kind)(
  "lays a %s flat on y = 0 at its reference size and mass with geared stretch sliders",
  (kind) => {
    const ref = AutoMovieArchetypeHairTie.REFERENCE[kind];
    const part = AutoMovieArchetypeHairTie.part({ kind });
    assertObjectPart(part, {
      kg: ref.mass,
      size: [ref.diameter, ref.thickness, ref.diameter],
      tolerance: 2e-3,
    });
    assert.deepEqual(
      Object.keys(part.sites!).sort(),
      ["hairWear", "leftStretchGrip", "mouthGrip", "rightStretchGrip", "wristWear"],
    );
  },
);

test.each(AutoMovieArchetypeHairTie.CHOICES.kind)("keeps both %s strands on the bends through stretch", (kind) => {
  const { diameter, thickness, stretch } = AutoMovieArchetypeHairTie.REFERENCE[kind];
  const radius = (diameter - thickness) / 2;
  // Each missing 15 degree side of the circumscribed polygon spans the two arc ends.
  const half = radius * Math.tan(Math.PI / 24);
  readObjects({ tie: AutoMovieArchetypeHairTie.part({ kind }) }, ({ compiler }) => {
    const reader = requireArchetypeFixture(compiler.model.prepare(
      { target: "part-model", id: "tie" },
      { tables: ["span"], sites: [] },
    ));
    for (const [line, z] of [["drawn:strandFront", radius], ["drawn:strandBack", -radius]] as const)
      for (const travel of [0, stretch / 2, stretch]) {
        const { span } = requireArchetypeFixture(reader.read({
          type: "span", line, state: { "drawn:stretch": [travel] },
        }));
        const { from, to } = span;
        assertTriple([from.x, from.y, from.z], [half + travel, thickness / 2, z], line);
        assertTriple([to.x, to.y, to.z], [-half - travel, thickness / 2, z], line);
        assert.ok(Math.abs(span.length - 2 * (half + travel)) < 1e-9);
        assert.equal(span.slack, false);
      }
  });
});

test.each(AutoMovieArchetypeHairTie.CHOICES.kind)("a resized %s lengthens both model spans by twice the stroke", (kind) => {
  for (const [diameter, thickness] of [[0.09, 0.006], [0.12, 0.006], [0.12, 0.012]] as const) {
    const size = { kind, diameter, thickness, stretch: 0.03 };
    readObjects({ tie: AutoMovieArchetypeHairTie.part(size) }, ({ compiler, site }) => {
      const reader = requireArchetypeFixture(compiler.model.prepare(
        { target: "part-model", id: "tie" },
        { tables: ["span"], sites: [] },
      ));
      for (const line of ["drawn:strandFront", "drawn:strandBack"]) {
        const rest = requireArchetypeFixture(reader.read({
          type: "span", line, state: { "drawn:stretch": [0] },
        })).span;
        for (const stretch of [0, 0.015, 0.03]) {
          const span = requireArchetypeFixture(reader.read({
            type: "span", line, state: { "drawn:stretch": [stretch] },
          })).span;
          assert.ok(Math.abs(span.length - rest.length - 2 * stretch) < 1e-9);
          assert.equal(span.slack, false);
          const x = site("tie", "leftStretchGrip", { stretch }).at[0];
          assert.ok(Math.abs(x - site("tie", "leftStretchGrip").at[0] - stretch) < 1e-9);
        }
      }
    });
  }
});

test("stretches both sides of the loop symmetrically along X", () =>
  readObjects({ tie: AutoMovieArchetypeHairTie.part({ kind: "elasticBand" }) }, ({ site }) => {
    const leftRest = site("tie", "leftStretchGrip").at;
    const rightRest = site("tie", "rightStretchGrip").at;
    const stretch = AutoMovieArchetypeHairTie.REFERENCE.elasticBand.stretch;
    assertTriple(
      site("tie", "leftStretchGrip", { stretch }).at,
      [leftRest[0] + stretch, leftRest[1], leftRest[2]],
      "left stretched",
    );
    assertTriple(
      site("tie", "rightStretchGrip", { stretch }).at,
      [rightRest[0] - stretch, rightRest[1], rightRest[2]],
      "right stretched",
    );
  }));

test("enforces hair tie inner opening and elastic stretch limits", () => {
  for (const params of [
    { kind: "elasticBand" as const, diameter: 0.007 },
    { kind: "elasticBand" as const, stretch: 0.045 },
    { kind: "elasticBand" as const, widest: 0.12 },
  ]) {
    assert.throws(() => readObjects({ bad: AutoMovieArchetypeHairTie.part(params) }, ({ weigh }) => weigh("bad")));
  }
});
