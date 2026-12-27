import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanCanalLight } from "./IHumanCanalLight";
import { shadeHumanCanals } from "./shadeHumanCanals";

const SIDES: number = 12;

/** A tube of rings behind a ring of outer skin, all of one radius. */
function tube(rings: number, radius: number, step: number): { positions: number[]; corners: number[]; canals: Int32Array } {
  const positions: number[] = [];
  const corners: number[] = [];
  for (let r: number = 0; r < rings; ++r)
    for (let s: number = 0; s < SIDES; ++s) {
      const turn: number = 2 * Math.PI * s / SIDES;
      positions.push(radius * AutoMovieGeometryMath.cos(turn), r * step, radius * AutoMovieGeometryMath.sin(turn));
      if (r === 0) continue;
      const [a, b]: [number, number] = [r * SIDES + s, r * SIDES + (s + 1) % SIDES];
      corners.push(a - SIDES, b - SIDES, a, b - SIDES, b, a);
    }
  return { positions, corners, canals: Int32Array.from({ length: rings * SIDES }, (_, v) => v < 2 * SIDES ? -1 : 0) };
}

describe("light inside a canal", (): void => {
  test("falls and reddens from the opening inward and leaves the outer skin", (): void => {
    const { positions, corners, canals } = tube(8, 0.005, 0.002);
    const { colors, gloss }: IHumanCanalLight = shadeHumanCanals(positions, corners, canals);
    const at = (ring: number): number[] => Array.from(colors.subarray(3 * ring * SIDES, 3 * ring * SIDES + 3));
    assert.deepEqual(at(0), [1, 1, 1]);
    assert.deepEqual(at(1), [1, 1, 1]);
    assert.deepEqual(at(2), [1, 1, 1]);
    for (let ring: number = 3; ring < 8; ++ring) {
      assert.ok(at(ring).every((value: number, c: number): boolean => value < at(ring - 1)[c]!));
      assert.ok(at(ring)[0]! > at(ring)[1]! && at(ring)[1]! > at(ring)[2]!);
    }
    assert.deepEqual([0, 1, 2, 7].map((ring: number): number => gloss[ring * SIDES]!), [1, 0, 0, 0]);
  });

  test("changes nothing on a skin without a canal", (): void => {
    const { positions, corners, canals } = tube(4, 0.005, 0.002);
    const { colors, gloss }: IHumanCanalLight = shadeHumanCanals(positions, corners, canals.fill(-1));
    assert.ok(colors.every((value: number): boolean => value === 1) && gloss.every((value: number): boolean => value === 1));
  });
});
