import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { exponential } from "./exponential";

function close(a: number[][], b: number[][], tolerance: number): boolean {
  return a.every((row: number[], i: number): boolean =>
    row.every((value: number, j: number): boolean => Math.abs(value - b[i]![j]!) <= tolerance),
  );
}

test("is the identity at the zero rotation vector", () => {
  assert.deepEqual(exponential([0, 0, 0]), [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ]);
});

test("turns by the vector's length about its direction", () => {
  // Rotation by π/2 about +Z.
  assert.ok(
    close(
      exponential([0, 0, Math.PI / 2]),
      [
        [0, -1, 0],
        [1, 0, 0],
        [0, 0, 1],
      ],
      1e-15,
    ),
  );
  // Rotation by θ about +X: [[1,0,0],[0,c,−s],[0,s,c]].
  const theta: number = 0.7;
  assert.ok(
    close(
      exponential([theta, 0, 0]),
      [
        [1, 0, 0],
        [0, Math.cos(theta), -Math.sin(theta)],
        [0, Math.sin(theta), Math.cos(theta)],
      ],
      1e-15,
    ),
  );
});

test("uses the series below 1e-6 rad and stays first-order exact", () => {
  // I + [p]x + [p]x²/2 to rounding; the quadratic term is 5e-15.
  const e: number = 1e-7;
  assert.ok(
    close(
      exponential([0, 0, e]),
      [
        [1, -e, 0],
        [e, 1, 0],
        [0, 0, 1],
      ],
      1e-14,
    ),
  );
});
