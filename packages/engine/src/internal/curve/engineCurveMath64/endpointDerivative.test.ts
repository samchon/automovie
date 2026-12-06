import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { endpointDerivative } from "./endpointDerivative";

describe("endpointDerivative", () => {
  test("reads 3 (P1 - P0) / dy and 3 (P3 - P2) / dy", () => {
    const span: [number, number, number][] = [
      [0, 0, 0],
      [0, 2, 0],
      [5, 2, 0],
      [5, 0, 1],
    ];
    assert.deepEqual(endpointDerivative(span, 0, 2), [0, 3, 0]);
    assert.deepEqual(endpointDerivative(span, 1, 2), [0, -3, 1.5]);
  });

  test("resolves a finite difference whose inactive terms overflow the ordinary formula", () => {
    // The far controls are near MAX_VALUE, so the ordinary weighted sum is
    // skipped; the start difference 3 (1 - 0) / 1 stays exact.
    const big: number = Number.MAX_VALUE / 2;
    const span: [number, number, number][] = [
      [0, 0, 0],
      [1, 0, 0],
      [big, 0, 0],
      [big, 0, 0],
    ];
    assert.deepEqual(endpointDerivative(span, 0, 1), [3, 0, 0]);
  });

  test("divides before multiplying when the difference would overflow", () => {
    // delta = MAX - (-MAX) overflows, so (3 delta) / dy and 3 (delta / dy)
    // overflow; with dy = 1 the reordered 3 (b / dy - a / dy) overflows too, so
    // the derivative is unresolved.
    const max: number = Number.MAX_VALUE;
    const span: [number, number, number][] = [
      [-max, 0, 0],
      [max, 0, 0],
      [max, 0, 0],
      [max, 0, 0],
    ];
    assert.throws(() => endpointDerivative(span, 0, 1), /unresolved in binary64/);
    // With dy = 8 the reordered 3 (MAX / 8 + MAX / 8) = 3 MAX / 4 fits.
    assert.deepEqual(endpointDerivative(span, 0, 8), [3 * (max / 8 + max / 8), 0, 0]);
  });
});
