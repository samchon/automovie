import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { IAutoMovieHumanToePart } from "@automovie/interface";

import { AutoMovieHumanToePart } from "../index";

describe("Toe part source", () => {
  const input: IAutoMovieHumanToePart.IInput = {
    name: "toe.left.1",
    centres: [
      [0, 5, 0],
      [10, 5, 1],
      [20, 5, 2],
    ],
    apex: [30, 5, 3],
    along: [1, 0, 0],
    height: 5,
    law: () => ({ breadth: 8, depth: 10, dorsal: 0.5, shoulder: 0.4 }),
    ranges: undefined,
    order: 16,
    gap: 4,
  };

  it("keeps an affine toe's foot-along station and lateral offset", () => {
    const source = AutoMovieHumanToePart.source(input);
    assert.ok(source.success);
    assert.equal(source.name, input.name);
    assert.equal(source.axis.type, "parallel");
    assert.ok(Math.abs(source.origin.x.knots[1]!.station - 30) <= 1e-6);
    assert.ok(Math.abs(source.origin.z.knots[1]!.value - 3) <= 1e-6);
  });

  it("returns the admitted section from both production entries", () => {
    const definition = AutoMovieHumanToePart.define(input);
    assert.ok(definition.part !== null);
    assert.ok(!("success" in definition));
    const realized = AutoMovieHumanToePart.create(input);
    assert.ok(realized.part !== null);
    assert.ok(realized.loft !== null);
    assert.ok(!("success" in realized));
  });

  const refusals: [string, IAutoMovieHumanToePart.IInput, string, RegExp][] = [
    [
      "refuses a repeated foot-along station",
      { ...input, apex: [20, 5, 3] },
      "toe source stations",
      /increasing foot-along clock: \[0,10,20,20\] mm/,
    ],
    [
      "refuses a centre off the affine origin",
      {
        ...input,
        centres: [
          [0, 5, 0],
          [10, 5, 2],
          [20, 5, 2],
        ],
      },
      "affine toe origin",
      /centre 1 misses the declared source origin by 1 mm/,
    ],
  ];
  for (const [title, invalid, contract, reason] of refusals)
    it(title, () => {
      const source = AutoMovieHumanToePart.source(invalid);
      assert.equal(source.success, false);
      assert.equal(source.part, null);
      assert.equal(source.loft, null);
      assert.equal(source.view, null);
      assert.equal(source.diagnostics[0]?.contract, contract);
      assert.match(source.diagnostics[0]!.detail, reason);

      const { success: _success, ...failure } = source;
      assert.deepEqual(AutoMovieHumanToePart.define(invalid), failure);
      assert.deepEqual(AutoMovieHumanToePart.create(invalid), failure);
    });
});
