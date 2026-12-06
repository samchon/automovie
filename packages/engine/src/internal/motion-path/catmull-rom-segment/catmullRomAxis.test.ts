import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { catmullRomAxis } from "./catmullRomAxis";

const at = (c: readonly number[], u: number): number => c[0]! + u * (c[1]! + u * (c[2]! + u * c[3]!));

describe("catmullRomAxis", () => {
  test("reduces to the straight segment for evenly spaced collinear values", () => {
    assert.deepEqual(catmullRomAxis(0, 1, 2, 3, 1, 1, 1), [1, 1, 0, 0]);
  });

  test("interpolates b at 0 and c at 1 for any knots", () => {
    const c: number[] = catmullRomAxis(-1, 2, 0.5, 4, 1.7, 1.2, 2.1);
    assert.equal(c[0], 2);
    assert.ok(Math.abs(at(c, 1) - 0.5) < 1e-14);
  });

  test("starts with Barry and Goldman's nonuniform tangent scaled to the own knot", () => {
    const [a, b, c, d] = [0, 1, 3, 4];
    const [before, own, after] = [1, Math.sqrt(2), 1];
    const coefficients: number[] = catmullRomAxis(a, b, c, d, before, own, after);
    const start: number = ((b - a) / before - (c - a) / (before + own) + (c - b) / own) * own;
    const end: number = ((c - b) / own - (d - b) / (own + after) + (d - c) / after) * own;
    assert.equal(coefficients[1], start);
    const slope: number = coefficients[1]! + 2 * coefficients[2]! + 3 * coefficients[3]!;
    assert.ok(Math.abs(slope - end) < 1e-14);
  });
});
