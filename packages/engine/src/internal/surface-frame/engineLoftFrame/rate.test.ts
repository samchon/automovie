import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { rate } from "./rate";

test("is the world rotation vector of the turn over the span", () => {
  // A quarter turn about +Y over a span of 2 turns at π/4 per unit.
  const w: [number, number, number] = rate(
    { origin: [0, 0, 0], u: [1, 0, 0], v: [0, 0, 1] },
    { origin: [0, 2, 0], u: [0, 0, -1], v: [1, 0, 0] },
    2,
  );
  assert.ok(Math.abs(w[0]) < 1e-15 && Math.abs(w[2]) < 1e-15);
  assert.ok(Math.abs(w[1] - Math.PI / 4) < 1e-15);
});

test("expresses the body turn in world axes", () => {
  // Start from u = +Y, v = +Z (columns +Y, −X, +Z) and turn a quarter about
  // its own u: the world axis of that turn is +Y as well.
  const w: [number, number, number] = rate(
    { origin: [0, 0, 0], u: [0, 1, 0], v: [0, 0, 1] },
    { origin: [0, 0, 0], u: [0, 1, 0], v: [1, 0, 0] },
    1,
  );
  assert.ok(Math.abs(Math.abs(w[1]) - Math.PI / 2) < 1e-15);
  assert.ok(Math.abs(w[0]) < 1e-15 && Math.abs(w[2]) < 1e-15);
});

test("is zero between equal frames", () => {
  const f = { origin: [0, 0, 0] as [number, number, number], u: [1, 0, 0] as [number, number, number], v: [0, 0, 1] as [number, number, number] };
  assert.ok(rate(f, f, 3).every((value: number): boolean => value === 0));
});
