import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { bisect } from "./bisect";

test("finds the bracketed crossing of a monotone residual within the range's resolution", () => {
  const root = bisect((a: number): number => a - 0.3, 1);
  assert.ok(Math.abs(root - 0.3) < 4e-12);
  // A falling residual: 1 - tan crosses zero once on (-1.5, 1.5), at a quarter pi.
  const falling = bisect((a: number): number => 1 - Math.tan(a), 1.5);
  assert.ok(Math.abs(falling - Math.PI / 4) < 2 * 1.5 * 2 ** -40);
});

test("takes the end with the smaller residual when the range brackets no crossing", () => {
  assert.equal(bisect((a: number): number => a + 5, 1), -1);
  assert.equal(bisect((a: number): number => 5 - a, 1), 1);
});
