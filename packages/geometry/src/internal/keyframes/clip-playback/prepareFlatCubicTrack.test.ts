import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { cubicHermiteValue } from "../../interpolation/interpolation/cubicHermiteValue";
import { prepareFlatCubicTrack } from "./prepareFlatCubicTrack";

describe("prepareFlatCubicTrack", () => {
  test("meets the value keys and their mean at u = 1/2 with zero tangents", () => {
    // Keys [in, value, out]: 2 then 6, flat tangents.
    const read = prepareFlatCubicTrack([0, 2, 0, 0, 6, 0], [1], 1, false);
    assert.deepEqual(read(0, 0), [2]);
    assert.deepEqual(read(1, 0), [6]);
    assert.deepEqual(read(0.5, 0), [4]);
  });

  test("scales the left out-tangent by the segment's span", () => {
    // h10(u) = u^3 - 2u^2 + u is 1/8 at u = 1/2; span 2 and slope 1 give 1/4.
    const read = prepareFlatCubicTrack([0, 0, 1, 0, 0, 0], [2], 1, false);
    assert.deepEqual(read(0.5, 0), [0.25]);
  });

  test("returns a unit rotation", () => {
    const q: number[] = prepareFlatCubicTrack(
      [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0],
      [1],
      4,
      true,
    )(0.5, 0);
    assert.ok(Math.abs(Math.hypot(...q) - 1) < 1e-15);
  });

  test("matches cubicHermiteValue bit-for-bit across wide tracks with hoisted basis (NM68)", () => {
    const width: number = 16;
    const owned: number[] = Array.from(
      { length: 2 * 3 * width },
      (_: unknown, i: number) => ((i * 37) % 19) * 0.125 - 1.1,
    );
    const span: number = 1.75;
    const read = prepareFlatCubicTrack(owned, [span], width, false);
    for (const u of [0, 0.25, 0.37, 0.73, 1]) {
      const actual: number[] = read(u, 0);
      for (let c: number = 0; c < width; ++c) {
        const expected: number = cubicHermiteValue(
          owned[width + c]!,
          owned[2 * width + c]!,
          owned[3 * width + width + c]!,
          owned[3 * width + c]!,
          span,
          u,
        );
        assert.ok(
          Object.is(actual[c], expected),
          `bit mismatch at u=${u}, c=${c}: ${actual[c]} vs ${expected}`,
        );
      }
    }
  });
});
