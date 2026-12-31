import type { IAutoMovieModelYield } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { scaleYield } from "./scaleYield";

/** Modulus in pascals and the size of each part, from which its stiffness follows. */
const MODULUS: number = 2 ** 20;

/** A round cord, a sheet and a cushion of one material, each stated at the size that it is drawn at. */
const stated = (size: number): readonly IAutoMovieModelYield[] => {
  const radius: number = 0.004 * size;
  const thickness: number = 0.001 * size;
  // The filling carries the same pressure at the same share of its depth.
  const area: number = 0.08 * size * size;
  return [
    {
      type: "cord", held: ["ring"], deviation: 0.002 * size,
      matter: {
        stretch: MODULUS * radius * radius,
        bend: MODULUS * radius * radius * radius * radius / 4,
        twist: MODULUS * radius * radius * radius * radius / 8,
        damping: 0.3, source: "test",
      },
    },
    { type: "cord", held: [], matter: { stretch: null, bend: 0, twist: 0, damping: 0, source: "test" } },
    {
      type: "sheet", held: ["hem"], along: "y", open: 0.25, source: "test",
      accuracy: { traction: 13, compliance: 0.0001, tangentVariation: 4, nodalError: 0.0002 },
      fabric: {
        warp: MODULUS * thickness, weft: MODULUS * thickness / 2, shear: MODULUS * thickness / 4,
        bending: MODULUS * thickness * thickness * thickness / 16, damping: 0.1,
      },
    },
    { type: "sheet", held: ["hem"], along: "x", source: "test", fabric: { bending: MODULUS * thickness * thickness * thickness } },
    {
      type: "squeeze", source: "test", area, greatest: 0.09 * size,
      readings: [[1000, 0.02], [4000, 0.05]].map(([pressure, depth]) => ({ load: pressure! * area, depth: depth! * size })),
    },
  ];
};

test("a part of the same material yields at another size as one that is stated at that size", (): void => {
  // Powers of two scale without rounding, so each stiffness has to agree exactly.
  for (const size of [2, 0.5, 1]) {
    assert.deepEqual(stated(1).map((give) => scaleYield(give, size)), stated(size));
    assert.deepEqual(stated(size).map((give) => scaleYield(give, 1 / size)), stated(1));
  }
});
