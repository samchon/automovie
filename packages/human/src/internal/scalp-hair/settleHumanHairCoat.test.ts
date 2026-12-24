import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanHairStrands } from "./IHumanHairStrands";
import { settleHumanHairCoat } from "./settleHumanHairCoat";

const CENTRE: AutoMovieVector3Tuple = [0, 1.6, 0];
const POINTS: number = 10;
const COUNT: number = 400;

/** Straight hair around a cylinder of 11 centimetres. The first stands two centimetres clear. */
function hang(tied: number): IHumanHairStrands {
  const positions: Float64Array = new Float64Array(3 * POINTS * COUNT);
  for (let i: number = 0; i < COUNT; ++i)
    for (let k: number = 0; k < POINTS; ++k) {
      const depth: number = i === 0 && k > 0 ? 0.13 : 0.11;
      const angle: number = 2 * Math.PI * i / COUNT;
      positions.set([depth * Math.cos(angle), 1.55 - 0.1 * k / (POINTS - 1), depth * Math.sin(angle)], 3 * (POINTS * i + k));
    }
  return {
    count: COUNT, points: POINTS, positions,
    radii: new Float32Array(POINTS * COUNT), tones: new Float32Array(COUNT), keys: new Uint32Array(COUNT),
    locks: {
      of: new Uint32Array(COUNT), sides: new Int8Array(COUNT), singles: new Uint8Array(COUNT),
      tied: Uint8Array.from({ length: COUNT }, (_: unknown, i: number): number => i === 0 ? tied : 0),
      edges: new Float64Array(COUNT), side: (): number => 0,
    },
  };
}

const SHELL = { radius: (): number => 0.09, clear: (): void => {} };

test("a hair clear of the cut comes back to its surface and the others stay", (): void => {
  const loose: IHumanHairStrands = hang(0);
  const { positions }: IHumanHairStrands = settleHumanHairCoat(loose, SHELL, CENTRE);
  for (let k: number = 1; k < POINTS; ++k) {
    const depth: number = Math.hypot(positions[3 * k]!, positions[3 * k + 2]!);
    // The surface is counted in millimetres, and the hair may lie one more over it.
    assert.ok(depth > 0.11 && depth <= 0.112 + 1e-9, `${depth}`);
    assert.equal(positions[3 * k + 1], loose.positions[3 * k + 1]);
  }
  assert.deepEqual(positions.subarray(3 * POINTS), loose.positions.subarray(3 * POINTS));
});

test("hair in a tie and hair without locks stay", (): void => {
  const tied: IHumanHairStrands = hang(1);
  assert.deepEqual(settleHumanHairCoat(tied, SHELL, CENTRE).positions, tied.positions);
  const { locks: _, ...bare }: IHumanHairStrands = hang(0);
  assert.equal(settleHumanHairCoat(bare, SHELL, CENTRE), bare);
});
