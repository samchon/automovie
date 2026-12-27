import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanHairStrands } from "./IHumanHairStrands";
import { shadeHumanHair } from "./shadeHumanHair";

/** Hairs along each side of the block. */
const SIDE: number = 160;

/** Distance between two hairs, half a cell of the grid, metres. */
const STEP: number = 0.0025;

/** An even block of straight hairs, 0.4 m wide, whose widths repeat `radii`. */
function block(radii: readonly number[]): IHumanHairStrands {
  const count: number = SIDE * SIDE;
  const positions: Float64Array = new Float64Array(6 * count);
  for (let i: number = 0; i < count; ++i) {
    const x: number = STEP * (i % SIDE);
    const y: number = STEP * Math.floor(i / SIDE);
    positions.set([x, y, 0, x, y, 0.4], 6 * i);
  }
  return {
    count,
    points: 2,
    positions,
    radii: Float32Array.from({ length: 2 * count }, (_: unknown, i: number): number =>
      radii[Math.floor(i / 2) % radii.length]!),
    tones: new Float32Array(count),
    keys: Uint32Array.from({ length: count }, (_: unknown, i: number): number => i),
  };
}

test("skin inside even hair takes the light of the source's depth, however wide the hairs are drawn", (): void => {
  // Every hair shadows 55 micrometres at 20,000 hairs, so a 5 mm cell holds this depth.
  const mass: number = 0.005 * 0.000055 * 20_000 / (SIDE * SIDE) / (STEP * STEP);
  // The four samples weigh 1.7, 1.46, 2.4 and 2.75 and all lie inside the block,
  // as do the last three of them to every side.
  const light: number = 0.4 * AutoMovieGeometryMath.exp(-2.9 * mass * (1.46 + 2.4 + 2.75)) +
    0.6 * AutoMovieGeometryMath.exp(-2.9 * mass * (1.7 + 1.46 + 2.4 + 2.75));
  for (const radii of [[0.00003], [0.0002], [0.0001, 0.0003, 0.0002]]) {
    const { reach }: ReturnType<typeof shadeHumanHair> = shadeHumanHair(block(radii), [0.2, 0.2, 0.2]);
    for (const normal of [[0, 1, 0], [1, 0, 0]] as const)
      assert.ok(Math.abs(reach([0.2, 0.2, 0.2], [...normal]) - light) < 0.01);
    // Skin off the block keeps its light.
    assert.equal(reach([0.2, 0.6, 0.2], [0, 1, 0]), 1);
  }
});

test("skin beside the hair keeps the light that comes from its open side", (): void => {
  const { reach }: ReturnType<typeof shadeHumanHair> = shadeHumanHair(block([0.00003]), [0.2, 0.2, 0.2]);
  const deep: number = reach([0.2, 0.2, 0.2], [0, 1, 0]);
  // The wall of the block, seen along it: hair over the skin, none to one side.
  const edge: number = reach([0.003, 0.2, 0.2], [0, 1, 0]);
  const mass: number = 0.005 * 0.000055 * 20_000 / (SIDE * SIDE) / (STEP * STEP);
  // The light from the side comes in whole, less what the border's own cells hold.
  const side: number = 0.4 * (1 - AutoMovieGeometryMath.exp(-2.9 * mass * (1.46 + 2.4 + 2.75)));
  assert.ok(edge - deep > 0.7 * side && edge < 1, `${edge} over ${deep}, ${side}`);
});
