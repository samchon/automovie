import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IGarmentPair } from "./IGarmentPair";
import { prepareGarmentBarrier } from "./prepareGarmentBarrier";
import { prepareGarmentFriction } from "./prepareGarmentFriction";

const [ACTIVATION, STIFFNESS, COEFFICIENT, SLIP] = [1e-3, 7, 0.3, 4e-5];

/** A point over a face, and two crossing edges, each 2.4 mm apart with an offset of 2 mm. */
const START: Float64Array = Float64Array.of(
  0.3, 0.0024, 0.2, 0, 0, 0, 0, 0, 1, 1, 0, 0,
  0, 5.0024, 0, 1, 5.0024, 0, 0.5, 5, -0.4, 0.5, 5, 0.6,
);
const PAIRS: readonly IGarmentPair[] = [
  { vertices: [0, 1, 2, 3], edges: false, type: 6, offset: 0.002, parallel: 0 },
  { vertices: [4, 5, 6, 7], edges: true, type: 8, offset: 0.002, parallel: 0 },
];

/** Move the first feature of each pair along X and Z and up, from `START`. */
function slide(x: number, z: number): Float64Array {
  const positions: Float64Array = START.slice();
  for (const i of [0, 4, 5]) {
    positions[3 * i]! += x;
    positions[3 * i + 2]! += z;
  }
  return positions;
}

/** The friction of both pairs with the contact at `START`, read at a later pose. */
function prepare(pairs: readonly IGarmentPair[] = PAIRS): { positions: Float64Array; term: ReturnType<typeof prepareGarmentFriction> } {
  const positions: Float64Array = START.slice();
  const term = prepareGarmentFriction({
    positions, start: START, pairs, stiffness: STIFFNESS, activation: ACTIVATION, coefficient: COEFFICIENT, slip: SLIP,
  });
  return { positions, term };
}

describe("prepareGarmentFriction", () => {
  it("opposes a fast slip by the coefficient times the normal force", () => {
    const barrier = prepareGarmentBarrier(ACTIVATION);
    const { positions, term } = prepare();
    positions.set(slide(3e-3, 4e-3));
    const gradient: Float64Array = new Float64Array(START.length);
    term.force(gradient);
    const features: readonly (readonly [IGarmentPair, readonly number[]])[] =
      [[PAIRS[0]!, [0]], [PAIRS[1]!, [4, 5]]];
    for (const [pair, first] of features) {
      let normal: number = 0;
      barrier.differentiate([pair], START, (i, _x, y): void => {
        if (first.includes(i)) normal -= STIFFNESS * y;
      });
      assert.ok(normal > 0);
      const force: number[] = [0, 1, 2].map((k) => first.reduce((sum, i) => sum + gradient[3 * i + k]!, 0));
      // The slip runs along (3, 4) in X and Z.
      for (const [k, share] of [0.6, 0, 0.8].entries())
        assert.ok(nclose(force[k]!, share * COEFFICIENT * normal, 1e-12 * normal), `${force}`);
      // The two features push each other alike.
      for (let k: number = 0; k < 3; ++k)
        assert.ok(Math.abs(pair.vertices.reduce((sum, i) => sum + gradient[3 * i + k]!, 0)) < 1e-12 * normal);
    }
  });

  it("derives its force and its tangent from its energy, below and above the slip", () => {
    for (const scale of [0.1, 0.9, 5]) {
      const { positions, term } = prepare();
      const direction: Float64Array = Float64Array.from(START, (_, i) => Math.sin(3 * i + 1));
      const pose: Float64Array = slide(0.6 * scale * SLIP, 0.8 * scale * SLIP);
      const at = (t: number): Float64Array => {
        positions.set(pose.map((value, i) => value + t * direction[i]!));
        const gradient: Float64Array = new Float64Array(START.length);
        term.force(gradient);
        return gradient;
      };
      const along = (gradient: Float64Array): number =>
        gradient.reduce((sum, value, i) => sum + value * direction[i]!, 0);
      const h: number = 1e-4 * SLIP;
      at(h);
      const high: number = term.energy();
      const up: number = along(at(h));
      at(-h);
      const low: number = term.energy();
      const down: number = along(at(-h));
      const slope: number = along(at(0));
      assert.ok(nclose((high - low) / (2 * h), slope, 1e-6 * Math.abs(slope)));
      let curve: number = 0;
      term.stiffen((row, column, values): void => {
        assert.ok(row >= column);
        for (let p: number = 0; p < 3; ++p)
          for (let q: number = 0; q < 3; ++q)
            curve += (row === column ? 1 : 2) * values[3 * p + q]! * direction[3 * row + p]! * direction[3 * column + q]!;
      });
      assert.ok(curve >= 0);
      assert.ok(nclose((up - down) / (2 * h), curve, 1e-5 * curve), `${(up - down) / (2 * h)} vs ${curve}`);
    }
  });

  it("leaves nearly parallel edges and pairs out of reach without friction", () => {
    const { positions, term } = prepare([
      { ...PAIRS[1]!, parallel: 1 }, { ...PAIRS[0]!, offset: 0.001 },
    ]);
    positions.set(slide(1e-3, 0));
    assert.equal(term.energy(), 0);
  });
});
