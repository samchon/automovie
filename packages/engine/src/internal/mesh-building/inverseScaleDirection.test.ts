import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { inverseScaleDirection } from "./inverseScaleDirection";

describe("inverseScaleDirection", () => {
  test("is parallel to normal / scale, scaled so its largest exponent is the leading one", () => {
    // (1 / 2, 1 / 4, 0) has leading exponent -1, so it is returned times 2.
    assert.deepEqual(inverseScaleDirection({ x: 1, y: 1, z: 0 }, { x: 2, y: 4, z: 1 }), { x: 1, y: 0.5, z: 0 });
    assert.deepEqual(inverseScaleDirection({ x: -3, y: 0, z: 0 }, { x: 0.5, y: 1, z: 1 }), { x: -1.5, y: 0, z: 0 });
  });

  test("keeps the direction where a plain reciprocal scale would overflow or underflow", () => {
    // 1 / 2^-1074 overflows; the ratio keeps x alone, y vanishes relative to it.
    const lifted = inverseScaleDirection({ x: 1, y: 1, z: 0 }, { x: 2 ** -1074, y: 1, z: 1 });
    assert.ok(Number.isFinite(lifted.x) && lifted.x > 0);
    assert.equal(lifted.y / lifted.x, 2 ** -1074);
    const shrunk = inverseScaleDirection({ x: 2 ** -1074, y: 0, z: 2 ** -1074 }, { x: Number.MAX_VALUE, y: 1, z: 1 });
    // z / 1 dominates; x / MAX_VALUE is far below it but its direction is kept.
    assert.ok(shrunk.z > 0 && shrunk.x >= 0 && shrunk.x < shrunk.z);
  });
});
