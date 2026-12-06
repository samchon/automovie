import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { polarPhases } from "./polarPhases";

function close(actual: number[], expected: number[]): void {
  assert.equal(actual.length, expected.length);
  actual.forEach((value: number, i: number): void => assert.ok(Math.abs(value - expected[i]!) < 1e-14, `${i}: ${value} vs ${expected[i]}`));
}

test("reads counter-clockwise angles about the axis point, unwrapped", () => {
  close(polarPhases([[2, 1], [1, 2], [0, 1], [1, 0]], [1, 1]), [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]);
});

test("starts in [0, 2π) and stays continuous past the branch cut", () => {
  // atan2 gives −π/2 first, lifted to 3π/2; the next 0 unwraps to 2π.
  close(polarPhases([[1, 0], [2, 1], [1, 2]], [1, 1]), [(3 * Math.PI) / 2, 2 * Math.PI, (5 * Math.PI) / 2]);
});

test("decreases monotonically for a clockwise ring", () => {
  close(polarPhases([[2, 1], [1, 0], [0, 1], [1, 2]], [1, 1]), [0, -Math.PI / 2, -Math.PI, (-3 * Math.PI) / 2]);
});
