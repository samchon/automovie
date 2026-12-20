import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieTransform } from "@automovie/interface";

import { AutoMovieGeometryProductionModelOperations } from "@automovie/geometry";
import { readLocal } from "./readLocal";
import { readWorld } from "./readWorld";
import { validateInfluence } from "./validateInfluence";

describe("required resolver reads", () => {
  test("borrows a present entry and names the missing node, its role and owner", () => {
    const matrix = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    const local: IAutoMovieTransform = {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    };
    assert.equal(readWorld(new Map([["a", matrix]]), "a", "aim owner"), matrix);
    assert.equal(readLocal(new Map([["a", local]]), "a"), local);
    assert.throws(() => readWorld(new Map(), "b", "aim owner"), /^Error: world driver aim owner node "b" was not provided$/);
    assert.throws(() => readWorld(new Map(), "b", "chain", "solver"), /^Error: solver chain node "b" was not provided$/);
    assert.throws(() => readLocal(new Map(), "b"), /^Error: world driver descendant local transform node "b" was not provided$/);
    assert.throws(() => readLocal(new Map(), "b", "rest"), /^Error: rest node "b" was not provided$/);
  });

  test("admits influences from zero through one", () => {
    for (const influence of [0, 0.5, 1]) validateInfluence("aim", influence);
    for (const influence of [-Number.MIN_VALUE, 1 + Number.EPSILON, Infinity])
      assert.throws(
        () => validateInfluence("aim", influence),
        new RegExp(`^Error: world driver aim influence must be between 0 and 1, but was ${influence}$`),
      );
  });

  test("prefixes placement children with one slash", () => {
    assert.equal(AutoMovieGeometryProductionModelOperations.placementNodePrefix("bay/left"), "bay/left/");
    assert.equal(AutoMovieGeometryProductionModelOperations.placementNodePrefix(""), "/");
  });
});
