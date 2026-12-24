import * as AutoMovieGeometrySolidMeshOperations from "../../operations/AutoMovieGeometrySolidMeshOperations";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareSolidMeshTurnKey } from "./prepareSolidMeshTurnKey";

const solidMeshConstraintsTurnKey = AutoMovieGeometrySolidMeshOperations.solidMeshConstraintsTurnKey;

describe("prepareSolidMeshTurnKey", (): void => {
  test("packs a pair and a turn of -1, 0 or 1 into one integer", (): void => {
    const key = prepareSolidMeshTurnKey(10);
    assert.equal(key(2, 5, 0), (2 * 10 + 5) * 3 + 1);
    assert.equal(key(2, 5, 1), (2 * 10 + 5) * 3 + 2);
    assert.equal(key(2, 5, -1), (2 * 10 + 5) * 3);
  });

  test("names a reversed pair by the negated turn", (): void => {
    const key = prepareSolidMeshTurnKey(10);
    assert.equal(key(5, 2, 1), key(2, 5, -1));
    assert.equal(key(5, 2, 0), key(2, 5, 0));
    // A pair of one vertex with a turn of one is the same edge read backward.
    assert.equal(key(3, 3, -1), key(3, 3, 1));
    assert.notEqual(key(3, 3, 1), key(3, 3, 0));
  });

  test("reads the string identity outside the packed range", (): void => {
    const key = prepareSolidMeshTurnKey(10);
    assert.equal(key(2, 5, 2), solidMeshConstraintsTurnKey(2, 5, 2));
    assert.equal(key(2, 12, 0), solidMeshConstraintsTurnKey(2, 12, 0));
    assert.equal(key(-1, 5, 0), solidMeshConstraintsTurnKey(-1, 5, 0));
    assert.equal(key(0.5, 5, 0), solidMeshConstraintsTurnKey(0.5, 5, 0));
  });

  test("reads the string identity above the packing limit", (): void => {
    const key = prepareSolidMeshTurnKey(54_794_159);
    assert.equal(key(1, 2, 0), solidMeshConstraintsTurnKey(1, 2, 0));
    assert.equal(typeof prepareSolidMeshTurnKey(54_794_158)(1, 2, 0), "number");
  });
});
