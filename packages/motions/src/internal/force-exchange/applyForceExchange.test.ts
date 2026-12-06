import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { applyForceExchange } from "./applyForceExchange";

describe("applyForceExchange", () => {
  const v = { x: 0.3, y: -1.2, z: 2 };

  test("leaves a vector under the identity and maps the basis to the tensor's columns", () => {
    assert.deepEqual(
      applyForceExchange(
        [
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 1],
        ],
        v,
      ),
      v,
    );
    const m: number[][] = [
      [1, 2, 3],
      [4, 5, 6],
      [7, 8, 9],
    ];
    assert.deepEqual(applyForceExchange(m, { x: 0, y: 1, z: 0 }), { x: 2, y: 5, z: 8 });
  });

  test("undoes a rotation with its transpose", () => {
    const c: number = Math.cos(0.7);
    const s: number = Math.sin(0.7);
    const r: number[][] = [
      [c, 0, s],
      [0, 1, 0],
      [-s, 0, c],
    ];
    const rt: number[][] = r.map((_, i: number) => r.map((row: number[]) => row[i]!));
    const back = applyForceExchange(rt, applyForceExchange(r, v));
    assert.ok(Math.abs(back.x - v.x) < 1e-12 && Math.abs(back.y - v.y) < 1e-12 && Math.abs(back.z - v.z) < 1e-12);
  });
});
