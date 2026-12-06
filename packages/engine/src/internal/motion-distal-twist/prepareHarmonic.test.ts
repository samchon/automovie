import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareHarmonic } from "./prepareHarmonic";

type V = { x: number; y: number; z: number };
const dot = (a: V, b: V): number => a.x * b.x + a.y * b.y + a.z * b.z;
const cross = (a: V, b: V): V => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});
/** Rodrigues' rotation of v about unit u by r radians. */
function rodrigues(u: V, v: V, r: number): V {
  const c = Math.cos(r);
  const s = Math.sin(r);
  const w = cross(u, v);
  const k = dot(u, v) * (1 - c);
  return { x: v.x * c + w.x * s + u.x * k, y: v.y * c + w.y * s + u.y * k, z: v.z * c + w.z * s + u.z * k };
}

describe("prepareHarmonic", () => {
  test("factors the dot of x with n turned about u into a sinusoid", () => {
    const u = { x: 0.6, y: 0, z: 0.8 };
    const n = { x: 0.2, y: -0.5, z: 0.4 };
    const x = { x: -0.3, y: 0.9, z: 0.1 };
    const [c, a, b] = prepareHarmonic(u)(n)(x);
    for (const r of [0, 0.4, 1.9, -2.6])
      assert.ok(nclose(c + a * Math.cos(r) + b * Math.sin(r), dot(rodrigues(u, n, r), x), 1e-15));
  });

  test("reads a quarter turn of y about z as minus x", () => {
    const [c, a, b] = prepareHarmonic({ x: 0, y: 0, z: 1 })({ x: 0, y: 1, z: 0 })({ x: 1, y: 0, z: 0 });
    assert.deepEqual([c, a, b], [0, 0, -1]);
  });
});
