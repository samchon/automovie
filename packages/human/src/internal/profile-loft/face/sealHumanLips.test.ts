import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_LIP_SLIT_END } from "./HUMAN_LIP_SLIT_END";
import type { IHumanMouth } from "./IHumanMouth";
import { sealHumanLips } from "./sealHumanLips";

/** A mouth 50 mm wide on a straight line 1.5 m up and 0.14 m ahead. */
const MOUTH: Pick<IHumanMouth, "half" | "middle" | "contact" | "slit"> = {
  half: 25,
  middle: (): number => 1500,
  contact: (): readonly [number, number] => [1500, 140],
  slit: { cut: 0.9, open: { from: 0.4, to: 0.7 }, front: () => 146, behind: () => 9 },
};

/** Height over the line, in millimetres, of a point that stood `off` over it, `behind` it and `side` of the midline. */
function sealed(off: number, behind: number = 0, side: number = 0, mouth: typeof MOUTH = MOUTH): number {
  const positions: Float64Array = Float64Array.from([(140 - behind) / 1000, (1500 + off) / 1000, side / 1000]);
  sealHumanLips(mouth as IHumanMouth, positions);
  return 1000 * positions[1]! - 1500;
}

describe("sealHumanLips", () => {
  test("a curved seal holds its clearance on shared intervals and crosses on staggered ones", () => {
    const middle = (side: number): number => {
      const z: number = MOUTH.half * side;
      return 1500 + 0.03 * z * z / 2;
    };
    const mouth = {
      ...MOUTH, middle,
      contact: (side: number): readonly [number, number] => [middle(side), 140],
    };
    const wall = (sign: number, stations: number[]): number[] => {
      const points = Float64Array.from(stations.flatMap((z) =>
        [0.14, (middle(Math.abs(z) / MOUTH.half) + sign * MOUTH.slit.cut) / 1000, z / 1000]));
      sealHumanLips(mouth as IHumanMouth, points);
      return stations.map((_, i) => 1000 * points[3 * i + 1]!);
    };
    const stations = [-1, -0.5, 0, 0.5, 1];
    const upper = wall(1, stations);
    const lower = wall(-1, stations);
    // Each difference is linear on a common interval. Its extrema
    // occur at the ends even when the construction curve bends.
    for (let i = 0; i < stations.length; ++i)
      assert.ok(Math.abs(upper[i]! - lower[i]! - 0.001) < 1e-9);
    // Negative control: removing alternate vertices leaves a chord
    // 0.03 / 8 mm above the curve. The sign reverses at the next knot.
    const atZero = upper[2]! - (lower[1]! + lower[3]!) / 2;
    const atHalf = (upper[2]! + upper[4]!) / 2 - lower[3]!;
    assert.ok(Math.abs(atZero - (0.001 - 0.03 / 8)) < 1e-9);
    assert.ok(Math.abs(atHalf - (0.001 + 0.03 / 8)) < 1e-9);
  });

  test("brings both walls of the slit onto one line, each on its own side of it", () => {
    for (const side of [-15, 0, 15]) for (const behind of [-5, 0, 1.8, 3.6]) {
      const [upper, lower]: [number, number] = [sealed(0.9, behind, side), sealed(-0.9, behind, side)];
      assert.ok(upper > 0 && upper < 0.01, `upper ${upper}`);
      assert.ok(Math.abs(upper + lower) < 1e-9);
    }
  });

  test("the round edges of the slit close with its walls, up to its ends", () => {
    // The mesh rounds the edge at which a wall goes over into the front of the lip. A row of its points that stays
    // behind stands along the line as teeth, and an end that stays open turns the corner of the mouth down in a hook.
    for (const side of [0, 12, 20, 23]) for (const off of [0.9, 1.1, 1.25]) {
      const left: number = sealed(off, 0, side);
      assert.ok(left > 0 && left < 0.01, JSON.stringify({ side, off, left }));
    }
    // Past the slit the skin of the corner stays as it is.
    assert.ok(sealed(0.9, 0, 24.9) > 0.85);
  });

  test("each sealed wall releases smoothly across the skin from the slit end to the corner", () => {
    // The seal keeps the two walls 0.001 mm apart. Each side must
    // stay within its own half of this clearance.
    const clearance = 0.001 / 2;
    for (const count of [16, 32]) for (const side of [-1, 1]) for (const off of [0.9, 1.25]) {
      const start = MOUTH.half * HUMAN_LIP_SLIT_END;
      const width = MOUTH.half - start;
      const first = sealed(off, 0, side * start);
      assert.ok(first > 0 && first < 0.01);
      let previous = first;
      for (let i = 1; i <= count; ++i) {
        const z = side * (start + width * i / count);
        const now = sealed(off, 0, z);
        // The steepest slope of a cubic with level ends is 3/2
        // of the mean. A second pinch makes a local hook.
        assert.ok(now >= previous && now - previous <= 1.5 * (off - first) / count,
          JSON.stringify({ z, off, previous, now }));
        assert.ok(Math.abs(now + sealed(-off, 0, z)) < clearance);
        previous = now;
      }
      assert.ok(Math.abs(previous - off) < clearance);
    }
  });

  test("keeps points that stood within the slit on their own sides", () => {
    for (const off of [0.1, 0.3, 0.6]) {
      assert.ok(sealed(off) > 0, `${off}`);
      assert.ok(Math.abs(sealed(off) + sealed(-off)) < 1e-9);
    }
  });

  test("keeps the order of the skin over the line and all skin far from it", () => {
    let last: number = -Infinity;
    for (let off: number = 0.9; off < 5; off += 0.1) {
      const now: number = sealed(off);
      assert.ok(now > last, `${off}`);
      last = now;
    }
    for (const off of [-3, 3, 8]) assert.ok(Math.abs(sealed(off) - off) < 1e-9);
  });

  test("leaves the lips parted before the teeth and the cheek beside the mouth", () => {
    assert.ok(Math.abs(sealed(1.4, 7) - 1.4) < 1e-9);
    assert.ok(Math.abs(sealed(0.9, 0, 25.1) - 0.9) < 1e-9);
  });

  test("asks for the depth of the lips only close to their line", () => {
    let asked: number = 0;
    const counted: typeof MOUTH = { ...MOUTH, contact: (side) => (++asked, MOUTH.contact(side)) };
    sealed(0.5, 0, 0, counted);
    assert.ok(asked > 0);
    asked = 0;
    for (const [off, side] of [[100, 0], [-100, 10], [-300, -5], [0.5, 40]] as const) sealed(off, 0, side, counted);
    assert.equal(asked, 0);
  });
});
