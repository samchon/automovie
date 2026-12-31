import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertDrawnSizes } from "../../../internal/test/equipment-parts/assertDrawnSizes";
import { assertStacks } from "../../../internal/test/equipment-parts/assertStacks";
import { trialBand } from "../../../internal/test/equipment-parts/trialBand";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { partYields } from "../../../internal/test/parts/partYields";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeBanknote } from "./AutoMovieArchetypeBanknote";

test("lays a United States note flat at its published size and mass", () =>
  assertObjectPart(AutoMovieArchetypeBanknote.part(), { kg: 0.001, size: [0.156, 0.00011, 0.0663] }));

test("holds a banknote by its long edge and bundles another on it", () => {
  readObjects({ note: AutoMovieArchetypeBanknote.part() }, ({ site }) => {
    const { at, along, out } = site("note", "grip");
    assertTriple(at, [0, 0.000055, 0.03315], "grip");
    assertTriple(along, [1, 0, 0], "along the edge");
    assertTriple(out, [0, 0, 1], "out of the edge");
  });
  assertStacks(AutoMovieArchetypeBanknote.part(), 0.00011);
});

test("draws the sizes of a banknote", () =>
  assertDrawnSizes((drawn) => AutoMovieArchetypeBanknote.part(drawn), {
    length: { band: trialBand(0.12, 0.17), read: ({ extent }) => extent.max.x - extent.min.x },
    width: { band: trialBand(0.06, 0.08), read: ({ site }) => 2 * site("grip")[2] },
    thickness: { band: trialBand(0.0001, 0.0003), read: ({ site }) => site("top")[1] },
  }));

test("weighs a banknote of the published size by its paper", () =>
  readObjects(
    { same: AutoMovieArchetypeBanknote.part({ length: 0.156 }), told: AutoMovieArchetypeBanknote.part({ length: 0.14, kg: 0.0009 }) },
    ({ weigh }) => {
      const kg: number = weigh("same").mass;
      assert.ok(Math.abs(kg - 0.001) <= 6e-5, `${kg} kg`);
      assert.ok(Math.abs(weigh("told").mass - 0.0009) <= 1e-12);
    },
  ));

test("binds measured sheet to note in Banknote", () => {
  const sheet = { fabric: { bending: 0.00003, shear: 36 }, source: "sheet test" };
  const part = AutoMovieArchetypeBanknote.part({ sheet });
  assertStacks(part, 0.00011);
  readObjects({ part }, ({ site }) => {
    const pinch = site("part", "grip");
    assertTriple(pinch.at, [0, 0.000055, 0.03315], "measured edge");
    assertTriple(pinch.out, [0, 0, 1], "grip normal");
  });
  const measured = Object.entries(partYields(part));
  assert.equal(measured.length, 1);
  for (const [name, value] of measured) {
    assert.match(name, /note/);
    assert.equal(value.type, "sheet");
    assert.equal(value.along, "x");
    assert.deepEqual(value.fabric, sheet.fabric);
    assert.equal(value.source, sheet.source);
    assert.equal(new Set(value.held).size, 1);
  }
  assert.deepEqual(Object.keys(partYields(AutoMovieArchetypeBanknote.part())), []);
});
