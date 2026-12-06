import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { dragPhysicalPropFlutterRateMoment } from "./dragPhysicalPropFlutterRateMoment";

describe("dragPhysicalPropFlutterRateMoment", () => {
  // The integral of s |n + t s| (n + t s) over the chord s in [-1, 1].
  const quadrature = (n: number, t: number): number => {
    const count = 200_000;
    let sum = 0;
    for (let i = 0; i < count; i++) {
      const s = -1 + (2 * (i + 0.5)) / count;
      const v = n + t * s;
      sum += s * Math.abs(v) * v;
    }
    return (sum * 2) / count;
  };

  test("integrates a normal velocity that keeps its sign over the chord", () => {
    assert.ok(Math.abs(dragPhysicalPropFlutterRateMoment(2, 0.5) - quadrature(2, 0.5)) < 1e-8);
    assert.ok(Math.abs(dragPhysicalPropFlutterRateMoment(-2, 0.5) - quadrature(-2, 0.5)) < 1e-8);
  });

  test("integrates a normal velocity that changes sign inside the chord", () => {
    assert.ok(Math.abs(dragPhysicalPropFlutterRateMoment(0.3, 1) - quadrature(0.3, 1)) < 1e-8);
    assert.ok(Math.abs(dragPhysicalPropFlutterRateMoment(-0.4, -2) - quadrature(-0.4, -2)) < 1e-8);
  });

  test("meets the two forms where the zero reaches the chord's end", () => {
    assert.ok(Math.abs(dragPhysicalPropFlutterRateMoment(1, 1) - 4 / 3) < 1e-12);
    assert.ok(Math.abs(dragPhysicalPropFlutterRateMoment(1 - 1e-12, 1) - 4 / 3) < 1e-9);
  });
});
