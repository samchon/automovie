import { nclose } from "@automovie/config";
import type { IAutoMovieExpressionRecipe } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IFlattenedExpression } from "./IFlattenedExpression";
import { flattenExpressionRecipe } from "./flattenExpressionRecipe";

describe("flattenExpressionRecipe", () => {
  test("adds weighted bases and signed offsets, then scales the sides", () => {
    const smirk: IFlattenedExpression = flattenExpressionRecipe({
      name: "smirk",
      bases: [
        { type: "preset", preset: "happy", weight: 0.5 },
        { type: "preset", preset: "relaxed", weight: 0.5 },
      ],
      channels: { cheekSquintLeft: -0.5, jawLeft: 0.4 },
      asymmetry: { left: 0.5, right: -1 },
    });
    assert.equal(smirk.cycle, null);
    // (0.5 * 1 + 0.5 * 0.2) * 1.5 on the left; the right is silenced but named.
    assert.ok(nclose(smirk.weights.get("mouthSmileLeft")!, 0.9, 1e-6));
    assert.equal(smirk.weights.get("mouthSmileRight"), 0);
    // The offset passes the base and stops at 0.
    assert.equal(smirk.weights.get("cheekSquintLeft"), 0);
    // A jaw moved to the left is no half of a pair.
    assert.equal(smirk.weights.get("jawLeft"), 0.4);
  });

  test("flattens a nested recipe before it weighs it, and stops the sum at 1", () => {
    const wide: IAutoMovieExpressionRecipe = {
      name: "wide", bases: [], channels: { jawOpen: 0.9, eyeWideLeft: 0.6 }, asymmetry: { left: 1, right: 0 },
    };
    const both: IFlattenedExpression = flattenExpressionRecipe({
      name: "both",
      bases: [
        { type: "recipe", recipe: wide, weight: 0.5 },
        { type: "preset", preset: "aa", weight: 0.8 },
      ],
      channels: {},
    });
    // The nested left eye stops at 1 before it is halved.
    assert.equal(both.weights.get("eyeWideLeft"), 0.5);
    assert.equal(both.weights.get("jawOpen"), 1);
  });

  test("names the recipes of a cycle, and lets one recipe be used twice", () => {
    const bases: IAutoMovieExpressionRecipe["bases"][number][] = [];
    const first: IAutoMovieExpressionRecipe = { name: "first", bases, channels: {} };
    const second: IAutoMovieExpressionRecipe = {
      name: "second", bases: [{ type: "recipe", recipe: first, weight: 1 }], channels: {},
    };
    bases.push({ type: "recipe", recipe: second, weight: 1 });
    const outside: IFlattenedExpression = flattenExpressionRecipe({
      name: "outside", bases: [{ type: "recipe", recipe: first, weight: 1 }], channels: {},
    });
    assert.deepEqual(outside.cycle, ["first", "second", "first"]);

    const leaf: IAutoMovieExpressionRecipe = { name: "leaf", bases: [], channels: { jawOpen: 0.25 } };
    const twice: IFlattenedExpression = flattenExpressionRecipe({
      name: "twice",
      bases: [
        { type: "recipe", recipe: leaf, weight: 1 },
        { type: "recipe", recipe: leaf, weight: 1 },
      ],
      channels: {},
    });
    assert.equal(twice.cycle, null);
    assert.equal(twice.weights.get("jawOpen"), 0.5);
  });
});
