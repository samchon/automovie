import { nclose } from "@automovie/config";
import type { AutoMovieHumanIrisColor } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_IRIS_PALETTE } from "./HUMAN_IRIS_PALETTE";
import type { IHumanIrisPalette } from "./IHumanIrisPalette";
import { paintHumanIris } from "./paintHumanIris";

/**
 * Radial lines on a sphere of `radius` mm about its centre, plus the poles.
 * The mean adult globe has a 12 mm radial semi-axis, a 2 mm pupil and a
 * 5.85 mm limbus, so radii scale with `radius / 12`.
 */
function globe(radius: number, radii: readonly number[], turn: number = 0): number[] {
  const positions: number[] = [];
  for (const angle of [turn, turn + 2.1, turn + 4.4])
    for (const rho of radii) {
      const mm: number = (rho * radius) / 12;
      positions.push(
        Math.sqrt(radius * radius - mm * mm) / 1000,
        (mm * Math.cos(angle)) / 1000,
        (mm * Math.sin(angle)) / 1000,
      );
    }
  positions.push(-radius / 1000, 0, 0, 0, radius / 1000, 0);
  return positions;
}

function close(actual: Float32Array, offset: number, expected: readonly number[]): boolean {
  return expected.every((value: number, k: number): boolean => nclose(actual[offset + k]!, value, 1e-6));
}

// Pupil core, pure inner stroma, pure outer stroma, ring, sclera.
const RADII: readonly number[] = [0, 1.5, 2.3, 5.0, 5.7, 6.5];

test("all seven categories keep pupil, ring and sclera on the anatomical radii", (): void => {
  const pupils: Float32Array[] = [];
  for (const [color, palette] of Object.entries(HUMAN_IRIS_PALETTE) as [AutoMovieHumanIrisColor, IHumanIrisPalette][]) {
    const factors: Float32Array = paintHumanIris(globe(12, RADII), palette);
    for (let line: number = 0; line < 3; ++line) {
      const at: number = 3 * line * RADII.length;
      pupils.push(factors.slice(at, at + 6));
      assert.ok(close(factors, at + 6, palette.inner), `${color} inner`);
      assert.ok(close(factors, at + 9, palette.outer), `${color} outer`);
      const ring: number = 0.2126 * factors[at + 12]! + 0.7152 * factors[at + 13]! + 0.0722 * factors[at + 14]!;
      const outer: number = 0.2126 * palette.outer[0] + 0.7152 * palette.outer[1] + 0.0722 * palette.outer[2];
      assert.ok(ring < outer, `${color} ring`);
      assert.ok(close(factors, at + 15, [1, 1, 1]), `${color} sclera`);
    }
    // Back pole and equator stay white.
    assert.ok(close(factors, factors.length - 6, [1, 1, 1]) && close(factors, factors.length - 3, [1, 1, 1]));
  }
  for (const pupil of pupils) {
    assert.deepEqual(pupil, pupils[0]);
    for (const value of pupil) assert.ok(value < 0.03);
  }
});

test("hazel runs from brown at the pupil to green at the rim", (): void => {
  const factors: Float32Array = paintHumanIris(globe(12, RADII), HUMAN_IRIS_PALETTE.hazel);
  assert.ok(factors[6]! > factors[7]! && factors[7]! > factors[8]!);
  assert.ok(factors[10]! > factors[9]! && factors[10]! > factors[11]!);
});

test("the pattern turns with the globe about its gaze and scales with its size", (): void => {
  const radii: readonly number[] = [0, 1.9, 2.1, 3.2, 4.4, 5.6, 5.85, 6.0, 7];
  const reference: Float32Array = paintHumanIris(globe(12, radii), HUMAN_IRIS_PALETTE.green);
  for (const [radius, turn] of [[12, 0.7], [10.5, 0], [13, 2.9]] as const) {
    const factors: Float32Array = paintHumanIris(globe(radius, radii, turn), HUMAN_IRIS_PALETTE.green);
    for (let i: number = 0; i < reference.length; ++i)
      assert.ok(nclose(factors[i]!, reference[i]!, 1e-6), `${radius} mm turned ${turn} at ${i}`);
  }
  assert.throws((): Float32Array => paintHumanIris([0.01, 0, 0], HUMAN_IRIS_PALETTE.blue), /positive radius/u);
});
