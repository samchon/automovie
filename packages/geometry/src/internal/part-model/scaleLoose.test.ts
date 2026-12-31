import type { IAutoMovieRigLoose } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { scaleLoose } from "./scaleLoose";

const MODULUS: number = 2 ** 20;
const DENSITY: number = 1024;

/** A flat cord over a guide and a sheet of two panels, stated at the size that they are drawn at. */
const stated = (size: number): readonly IAutoMovieRigLoose[] => {
  const places = (...values: number[]): Float64Array => Float64Array.from(values, (value) => value * size);
  const radius: number = 0.004 * size;
  const thickness: number = 0.001 * size;
  const wide: number = 0.003 * size;
  const own = {
    material: "cotton",
    rest: places(0, 1, 0, 0, 0.5, 0, 0, 0, 0),
    begin: places(0, 1, 0, 0.1, 0.5, 0, 0, 0, 0),
    fixed: [
      { link: "post", points: Uint32Array.of(0), at: places(0.1, 0.2, 0.3) },
      { link: "ring", points: Uint32Array.of(2) },
    ],
    // A bead weighs by its volume.
    carries: [{ part: "bead", points: [], mass: DENSITY * wide * wide * wide, reach: 0.01 * size }, { part: "print", points: [] }],
    // Shares, strains and times belong to the material and not to its size.
    damping: 0.2, retardation: 0.01, breaks: 0.15,
  };
  return [
    {
      ...own, type: "cord", id: "strap", closed: false, radius,
      guides: [{ link: "wheel", center: { x: 0.1 * size, y: 0.5 * size, z: 0 }, radius: 0.05 * size, axis: { x: 0, y: 0, z: 1 }, side: null }],
      density: DENSITY * radius * radius,
      stretch: MODULUS * radius * radius,
      bend: MODULUS * radius * radius * radius * radius,
      twist: MODULUS * radius * radius * radius * radius / 2,
      flat: { out: Float64Array.of(1, 0, 0), thickness, bend: MODULUS * thickness * wide * wide * wide },
    },
    {
      ...own, type: "sheet", id: "cloth", triangles: Uint32Array.of(0, 1, 2), flat: places(0, 1, 0, 0.5, 0, 0),
      thickness, density: DENSITY * thickness,
      stretch: MODULUS * thickness, across: null, shear: MODULUS * thickness / 4,
      bend: MODULUS * thickness * thickness * thickness,
      panels: [{
        from: 0, count: 1, friction: 0.4, thickness: wide, density: DENSITY * wide, stretch: null,
        across: MODULUS * wide, shear: MODULUS * wide / 8, bend: MODULUS * wide * wide * wide,
      }, { from: 1, count: 0 }],
    },
  ];
};

test("loose matter of the same material acts at another size as one that is stated at that size", (): void => {
  // Powers of two scale without rounding, so each value has to agree exactly.
  for (const size of [2, 0.5, 1]) {
    assert.deepEqual(stated(1).map((row) => scaleLoose(row, size)), stated(size));
    assert.deepEqual(stated(size).map((row) => scaleLoose(row, 1 / size)), stated(1));
  }
});
