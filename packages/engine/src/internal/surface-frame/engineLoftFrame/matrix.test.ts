import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { matrix } from "./matrix";

test("stacks u, v × u and v as the columns", () => {
  // The horizontal frame's basis is the world axes.
  assert.deepEqual(matrix({ origin: [0, 5, 0], u: [1, 0, 0], v: [0, 0, 1] }), [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ]);
  // u = +Y, v = +Z: v × u = (0·0 − 1·1, 1·0 − 0·0, 0·1 − 0·0) = −X.
  assert.deepEqual(matrix({ origin: [0, 0, 0], u: [0, 1, 0], v: [0, 0, 1] }), [
    [0, -1, 0],
    [1, 0, 0],
    [0, 0, 1],
  ]);
});

test("is a proper rotation for an orthonormal frame", () => {
  const s: number = Math.SQRT1_2;
  const m: number[][] = matrix({ origin: [0, 0, 0], u: [s, 0, -s], v: [s, 0, s] });
  const det: number =
    m[0]![0]! * (m[1]![1]! * m[2]![2]! - m[1]![2]! * m[2]![1]!) -
    m[0]![1]! * (m[1]![0]! * m[2]![2]! - m[1]![2]! * m[2]![0]!) +
    m[0]![2]! * (m[1]![0]! * m[2]![1]! - m[1]![1]! * m[2]![0]!);
  assert.ok(Math.abs(det - 1) < 1e-15);
});
