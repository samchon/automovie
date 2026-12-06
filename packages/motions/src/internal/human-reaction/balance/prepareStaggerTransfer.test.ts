import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareStaggerTransfer } from "./prepareStaggerTransfer";

const from = { p: { x: 0, y: 0, z: 0 }, s: { x: 0.02, y: 0, z: -0.01 }, v: { x: 0.3, y: 0, z: 0.1 } };
const to = { x: 0.08, y: 0, z: 0.05 };
const w = 3.4;
const T = 0.25;

test("starts at the span's travel and velocity and moves the pressure to its end", () => {
  const read = prepareStaggerTransfer(from, to, T, w);
  const start = read(0);
  for (const axis of ["x", "z"] as const) {
    assert.ok(Math.abs(start.s[axis] - from.s[axis]) < 1e-12, axis);
    assert.ok(Math.abs(start.v[axis] - from.v[axis]) < 1e-12, axis);
    assert.ok(Math.abs(read(T).p[axis] - to[axis]) < 1e-12, axis);
  }
  assert.deepEqual(read(T + 1), read(T));
});

test("keeps the pendulum's law x'' = w^2 (x - p) and v = x' inside the span", () => {
  const read = prepareStaggerTransfer(from, to, T, w);
  const h = 1e-4;
  for (const t of [0.05, 0.125, 0.2]) {
    const [a, b, c] = [read(t - h), read(t), read(t + h)];
    for (const axis of ["x", "z"] as const) {
      const acceleration = (a.s[axis] - 2 * b.s[axis] + c.s[axis]) / (h * h);
      assert.ok(Math.abs(acceleration - w * w * (b.s[axis] - b.p[axis])) < 1e-5, `${t} ${axis}`);
      assert.ok(Math.abs((c.s[axis] - a.s[axis]) / (2 * h) - b.v[axis]) < 1e-7, `${t} ${axis}`);
    }
  }
});

test("moves the pressure on the minimum-jerk share, halfway at the middle second", () => {
  const p = prepareStaggerTransfer(from, to, T, w)(T / 2).p;
  assert.ok(Math.abs(p.x - 0.04) < 1e-15 && Math.abs(p.z - 0.025) < 1e-15);
});
