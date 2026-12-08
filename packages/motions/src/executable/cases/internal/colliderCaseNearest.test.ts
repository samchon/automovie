import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";
import { nclose } from "@automovie/config";

import { colliderCaseNearest } from "./colliderCaseNearest";

/**
 * Measure a point's distance to the nearest triangle.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines point-to-nearest-triangle distance for capture fixtures.
 * @evidence contracts/development/testing.md#behavioral-verification Queries the explicit right triangle with an external point.
 * @evidence contracts/development/testing.md#independent-expectations The closest point on the unit right triangle to (2, 0, 0) is its (1, 0, 0) corner, giving distance 1.
 */
test("measures 1 m from a point 2 m along +X to the unit right triangle's far corner", () => {
  const distance: number = colliderCaseNearest(new THREE.Vector3(2, 0, 0), [
    new THREE.Triangle(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(0, 1, 0),
    ),
  ]);
  assert.ok(nclose(distance, 1, 1e-12), `${distance}`);
});
