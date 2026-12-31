import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { types } from "node:util";
import { test } from "vitest";

import {
  AutoMovieArchetypeClimbingRope,
  AutoMovieArchetypeDeck,
  AutoMovieArchetypeDinghy,
  AutoMovieArchetypeDrumKit,
  AutoMovieArchetypeEscalator,
  AutoMovieArchetypeLeverMachine,
  AutoMovieArchetypeScenicShip,
} from "../../index";
import { comparePartProducts } from "../../internal/test/part-changes/comparePartProducts";
import { nameInput } from "../../internal/test/part-changes/nameInput";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";

type Size = IAutoMovieModelDeclaration.IBind<number, string>;

test("forwards a control that only an active variant states", () => {
  const compiler = new AutoMovieCompiler({ brands: types });
  const make = (length: Size) => AutoMovieArchetypeClimbingRope.part({ anchor: 3, length });
  try {
    for (const length of [2, 4, 2]) {
      const literal = readPartProducts(compiler, make(length));
      const named = readPartProducts(compiler, nameInput(make, "m", length));
      assert.deepEqual(literal.errors, []);
      assert.deepEqual(named.errors, []);
      assert.deepEqual(literal.controls, length === 2 ? { swing: 0, sway: 0 } : {});
      assert.deepEqual(named.controls, literal.controls);
      assert.deepEqual(named.ports, literal.ports);
      assert.deepEqual(named.sites, literal.sites);
      assert.deepEqual(named.warnings, literal.warnings);
    }
  } finally {
    compiler.close();
  }
});

for (const [name, unit, value, make] of [
  ["lever machine", "m", 0.04, (tube: Size) => AutoMovieArchetypeLeverMachine.part({ tube })],
  ["level run at threshold", "m", 6, (rise: Size) => AutoMovieArchetypeEscalator.part({ rise })],
  ["level run above threshold", "m", 6.1, (rise: Size) => AutoMovieArchetypeEscalator.part({ rise })],
  ["hi-hat", "m", 0.018, (hiHatGap: Size) => AutoMovieArchetypeDrumKit.part({ hiHatGap })],
  ["pedal", "degrees", 12, (pedalTravel: Size) => AutoMovieArchetypeDrumKit.part({ pedalTravel })],
  ["sail", "m2", 6, (mainArea: Size) => AutoMovieArchetypeDinghy.part({ mainArea })],
  ["boom", "m", 2.5, (boom: Size) => AutoMovieArchetypeDinghy.part({ boom })],
  ["deck", "m", 4, (beam: Size) => AutoMovieArchetypeDeck.part({ beam })],
  ["ship", "m", 0.9, (railHeight: Size) => AutoMovieArchetypeScenicShip.part({ kind: "oared", railHeight })],
] as const)
  test(`gives a number and a named dimension one product for the ${name}`, () => {
    const compiler = new AutoMovieCompiler({ brands: types });
    try {
      const literal = readPartProducts(compiler, make(value));
      const named = readPartProducts(compiler, nameInput(make, unit, value));
      assert.deepEqual(literal.errors, []);
      assert.deepEqual(named.errors, []);
      const { dimensions: _draw, ...products } = comparePartProducts(literal, named);
      for (const [field, changes] of Object.entries(products))
        assert.deepEqual(changes, [], field);
    } finally {
      compiler.close();
    }
  });
