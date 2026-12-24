import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanMouth } from "./IHumanMouth";
import { sealHumanLips } from "./sealHumanLips";

/** A mouth 50 mm wide on a straight line 1.5 m up and 0.14 m ahead. */
const MOUTH: Pick<IHumanMouth, "half" | "contact" | "slit"> = {
  half: 25,
  contact: (): readonly [number, number] => [1500, 140],
  slit: { cut: 0.9, open: { from: 0.4, to: 0.7 }, front: () => 146, behind: () => 9 },
};

/** Height over the line, in millimetres, of a point that stood `off` over it, `behind` it and `side` of the midline. */
function sealed(off: number, behind: number = 0, side: number = 0): number {
  const positions: Float64Array = Float64Array.from([(140 - behind) / 1000, (1500 + off) / 1000, side / 1000]);
  sealHumanLips(MOUTH as IHumanMouth, positions);
  return 1000 * positions[1]! - 1500;
}

describe("sealHumanLips", () => {
  test("brings both walls of the slit together and leaves a hair between them", () => {
    for (const side of [-15, 0, 15]) for (const behind of [-5, 0, 3.6]) {
      const [upper, lower]: [number, number] = [sealed(0.9, behind, side), sealed(-0.9, behind, side)];
      assert.ok(upper > 0 && upper < 0.1, `upper ${upper}`);
      assert.ok(Math.abs(upper + lower) < 1e-9);
    }
  });

  test("hangs the upper lip before the lower one, so that no look passes between them", () => {
    // Halfway back the lower wall stands higher than the upper one does in front and behind.
    const [upper, lower]: [number, number] = [sealed(0.9, 1.8), sealed(-0.9, 1.8)];
    assert.ok(upper > lower && upper - lower < 0.2, `${lower} to ${upper}`);
    for (const behind of [0, 3.6]) assert.ok(lower > sealed(0.9, behind), `${lower}`);
  });

  test("keeps the hair between points that stood within the slit", () => {
    for (const off of [0.1, 0.3, 0.6]) {
      assert.ok(sealed(off) > 0.04, `${off}`);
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
});
