import { nclose } from "@automovie/config";
import type { IAutoMovieCombinePhysicalMassProperties, IAutoMovieRigMass } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { linkMass } from "./linkMass";

const upright = { x: 0, y: 0, z: 0, w: 1 };

/** A bar of 3 kg and 2 m along X, 0.1 m high and 0.2 m deep, cut into equal pieces. */
function bar(pieces: number): IAutoMovieRigMass {
  const mass: number = 3 / pieces;
  const length: number = 2 / pieces;
  return linkMass(Array.from({ length: pieces }, (_, index): IAutoMovieCombinePhysicalMassProperties.IPart => ({
    mass,
    centerOfMass: { x: 5 + (index + 0.5) * length, y: 1, z: 0 },
    inertia: {
      x: mass * (0.01 + 0.04) / 12,
      y: mass * (length * length + 0.04) / 12,
      z: mass * (length * length + 0.01) / 12,
    },
    inertiaRotation: upright,
  })));
}

describe("The mass of a link", (): void => {
  test("does not depend on how a bar is cut", (): void => {
    for (const pieces of [1, 2, 7]) {
      const { mass, centre, moments, products } = bar(pieces);
      const actual: readonly number[] = [
        mass, centre.x, centre.y, centre.z, moments.x, moments.y, moments.z, products.x, products.y, products.z,
      ];
      const expected: readonly number[] = [3, 6, 1, 0, 3 * 0.05 / 12, 3 * 4.04 / 12, 3 * 4.01 / 12, 0, 0, 0];
      expected.forEach((value, index) => assert.ok(nclose(actual[index]!, value, 0.00003), `${pieces}, ${index}: ${actual[index]}`));
    }
  });

  test("turns the principal axes of a part into those of the link", (): void => {
    const half: number = Math.PI / 8;
    const { moments, products } = linkMass([{
      mass: 1, centerOfMass: { x: 0, y: 0, z: 0 }, inertia: { x: 1, y: 2, z: 3 },
      inertiaRotation: { x: 0, y: 0, z: Math.sin(half), w: Math.cos(half) },
    }]);
    // 45 degrees about Z: xx = yy = (1 + 2) / 2 and xy = sin 45 cos 45 (1 - 2).
    assert.ok(nclose(moments.x, 1.5, 0.001) && nclose(moments.y, 1.5, 0.001) && nclose(moments.z, 3, 0.001));
    assert.ok(nclose(products.z, -0.5, 0.001) && nclose(products.x, 0, 0.001) && nclose(products.y, 0, 0.001));
  });

  test("is 0 without a part", (): void => {
    const { mass, moments } = linkMass([]);
    assert.deepEqual([mass, moments.x, moments.y, moments.z], [0, 0, 0, 0]);
  });
});
