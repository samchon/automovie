import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { extend } from "./extend";

describe("extend", () => {
  test("extends values and slopes by the quadratic Taylor rule", () => {
    // value = v + d s1 + d^2 / 2 s2 and first = s1 + d s2, at d = 2.
    const rows = [[1, 2], [3, 4], [5, 6]] as const;
    assert.deepEqual(extend(rows, 1, 2, 2), {
      kind: "jet",
      order: 1,
      rows: [[17, 22], [13, 16], [5, 6]],
    });
    assert.deepEqual(extend(rows, 1, 2, 0), { kind: "value", order: 1, rows: [[17, 22]] });
  });

  test("copies the curvature row", () => {
    const rows = [[0, 0], [0, 0], [5, 6]] as const;
    const out = extend(rows, 1, 1, 2);
    assert.notEqual(out.rows[2], rows[2]);
  });

  test("refuses rows not of length twice the order", () => {
    assert.throws(() => extend([[1, 2], [3, 4], [5]], 1, 1, 0), /complete endpoint/);
  });

  test("refuses an overflowing value or first derivative row by name", () => {
    assert.throws(() => extend([[0, 0], [1e308, 0], [0, 0]], 1, 10, 0), /value row overflows/);
    // value = -1.5e308 + 1e308 + 0.5e308 = 0, but first = 1e308 + 1e308 overflows.
    assert.throws(
      () => extend([[-1.5e308, 0], [1e308, 0], [1e308, 0]], 1, 1, 2),
      /first derivative row overflows/,
    );
  });
});
