import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { carryIntoLink } from "./carryIntoLink";

const IDENTITY = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
} as const;

describe("carryIntoLink", (): void => {
  test("preserves unit local displacement when both links share a 2^54 world X origin at identity and relative turn", (): void => {
    const huge: number = 2 ** 54;
    // Link 0 and Link 1 share the exact same world origin (2^54, 0, 0) at identity rotation.
    // Old `(out + fromOrigin) - intoOrigin` rounded `(1 + 2^54) - 2^54` to 0.
    const identityPlaces = Float64Array.of(
      huge, 0, 0, 0, 0, 0, 1,
      huge, 0, 0, 0, 0, 0, 1,
    );
    const carried = carryIntoLink(identityPlaces, 0, { x: 1, y: 0, z: 0 }, 1, IDENTITY);
    assert.equal(carried[0], 1);
    assert.equal(carried[1], 0);
    assert.equal(carried[2], 0);

    // Same 2^54 translation plus +90 deg Z turn on link 0 and +90 deg Y turn on link 1:
    // link 0 local (1, 0, 0) rotates by +90 deg Z to world (0, 1, 0);
    // carried into link 1 rotated +90 deg Y, world (0, 1, 0) stays (0, 1, 0) and world (0, 0, 1) -> (-1, 0, 0).
    const s = Math.SQRT1_2;
    const turnedPlaces = Float64Array.of(
      huge, huge, 0, 0, 0, s, s,
      huge, huge, 0, 0, s, 0, s,
    );
    const turnedX = carryIntoLink(turnedPlaces, 0, { x: 1, y: 0, z: 0 }, 1, IDENTITY);
    assert.ok(Math.abs(turnedX[0]!) < 1e-12, `x=${turnedX[0]}`);
    assert.ok(Math.abs(turnedX[1]! - 1) < 1e-12, `y=${turnedX[1]}`);
    assert.ok(Math.abs(turnedX[2]!) < 1e-12, `z=${turnedX[2]}`);

    // Origin difference of +4 (1 ULP at 2^54) combined with local offset -3: exact net +1 along X.
    const shiftedPlaces = Float64Array.of(
      huge + 4, 0, 0, 0, 0, 0, 1,
      huge, 0, 0, 0, 0, 0, 1,
    );
    const shifted = carryIntoLink(shiftedPlaces, 0, { x: -3, y: 0.5, z: -0.25 }, 1, IDENTITY);
    assert.equal(shifted[0], 1);
    assert.equal(shifted[1], 0.5);
    assert.equal(shifted[2], -0.25);
  });
});
