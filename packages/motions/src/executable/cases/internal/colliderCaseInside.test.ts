import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { colliderCaseInside } from "./colliderCaseInside";

/**
 * Decide containment by the parity of a ray's crossings, the Jordan curve
 * theorem's rule.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines mesh containment for capture fixtures.
 * @evidence contracts/development/testing.md#behavioral-verification Queries a unit cube at its centre and beyond one face.
 * @evidence contracts/development/testing.md#independent-expectations Cube bounds independently distinguish inside and outside.
 */
test("places the unit cube's centre inside and a point 1 m off its side outside", () => {
  const corner = (x: number, y: number, z: number): THREE.Vector3 =>
    new THREE.Vector3(x, y, z);
  const cube: THREE.Triangle[] = [
    [corner(0, 0, 0), corner(1, 0, 0), corner(1, 1, 0), corner(0, 1, 0)],
    [corner(0, 0, 1), corner(1, 0, 1), corner(1, 1, 1), corner(0, 1, 1)],
    [corner(0, 0, 0), corner(1, 0, 0), corner(1, 0, 1), corner(0, 0, 1)],
    [corner(0, 1, 0), corner(1, 1, 0), corner(1, 1, 1), corner(0, 1, 1)],
    [corner(0, 0, 0), corner(0, 1, 0), corner(0, 1, 1), corner(0, 0, 1)],
    [corner(1, 0, 0), corner(1, 1, 0), corner(1, 1, 1), corner(1, 0, 1)],
  ].flatMap((q: THREE.Vector3[]): THREE.Triangle[] => [
    new THREE.Triangle(q[0]!, q[1]!, q[2]!),
    new THREE.Triangle(q[0]!, q[2]!, q[3]!),
  ]);
  assert.equal(colliderCaseInside(new THREE.Vector3(0.5, 0.5, 0.5), cube), true);
  assert.equal(colliderCaseInside(new THREE.Vector3(2, 0.5, 0.5), cube), false);
});
