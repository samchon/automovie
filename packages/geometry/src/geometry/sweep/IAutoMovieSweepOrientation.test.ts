import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { orientSweep } from "../../internal/sweep-form/orientSweep";
import { transportSweepSpine } from "../../internal/sweep-form/transportSweepSpine";
import type { IAutoMovieSweepOrientation } from "./IAutoMovieSweepOrientation";
import type { IAutoMovieSweepTransport } from "./IAutoMovieSweepTransport";

function makeTransport(count: number, liftZ: number): IAutoMovieSweepTransport {
  const transport: IAutoMovieSweepTransport = transportSweepSpine(count, true);
  for (let i: number = 0; i < count; ++i) {
    const t: number = i / (count - 1);
    transport.points.set([t * 10, Math.sin(Math.PI * t) * 2, liftZ * Math.sin(2 * Math.PI * t)], 3 * i);
  }
  transport.normal.set([0, 0, 1]);
  transport.update();
  return transport;
}

function readFrame(orientation: IAutoMovieSweepOrientation, u: number): number[] {
  const out: Float64Array = new Float64Array(15);
  out.fill(-777);
  orientation.frame(u, out, 2);
  assert.equal(out[0], -777);
  assert.equal(out[1], -777);
  assert.equal(out[14], -777);
  return Array.from(out.subarray(2, 14));
}

describe("IAutoMovieSweepOrientation", (): void => {
  test("update skips ungiven rotations, preserves orthonormal clamped frames, and avoids heap allocations", (): void => {
    for (const fixed of [false, true]) {
      const transport: IAutoMovieSweepTransport = makeTransport(8, 1.5);
      const knots: Float64Array = Float64Array.from([0, 0.25, 0.5, 0.75, 1]);
      const orientation: IAutoMovieSweepOrientation = orientSweep({
        transport,
        knots,
        fixed,
      });

      // Poison ungiven rotation slots with NaN to prove update() never reads them when given[k] === 0.
      orientation.rotations.fill(Number.NaN);
      orientation.given.fill(0);
      orientation.update();
      for (const u of [-0.5, 0, 0.33, 0.72, 1, 1.5]) {
        const f = readFrame(orientation, u);
        assert.ok(f.every(Number.isFinite), `fixed=${fixed}, u=${u}: finite`);
        const uLen: number = Math.hypot(f[3]!, f[4]!, f[5]!);
        const vLen: number = Math.hypot(f[6]!, f[7]!, f[8]!);
        const nLen: number = Math.hypot(f[9]!, f[10]!, f[11]!);
        assert.ok(Math.abs(uLen - 1) <= 1e-11);
        assert.ok(Math.abs(vLen - 1) <= 1e-11);
        assert.ok(Math.abs(nLen - 1) <= 1e-11);
      }

      // Clamping outside [0, 1] matches exact endpoints.
      assert.deepEqual(readFrame(orientation, -2), readFrame(orientation, 0));
      assert.deepEqual(readFrame(orientation, 2), readFrame(orientation, 1));

      // Set rotations only at stations 1 and 3; slots 0, 2, 4 stay NaN and remain unread.
      const s: number = Math.SQRT1_2;
      orientation.rotations.set([0, 0, s, s], 4 * 1);
      orientation.rotations.set([s, 0, 0, s], 4 * 3);
      orientation.given[1] = 1;
      orientation.given[3] = 1;

      const OrigF64 = globalThis.Float64Array;
      let f64Allocs: number = 0;
      const out: Float64Array = new OrigF64(12);
      try {
        globalThis.Float64Array = new Proxy(OrigF64, {
          construct(target, args, newTarget) {
            ++f64Allocs;
            return Reflect.construct(target, args, newTarget);
          },
        });
        orientation.update();
        orientation.update();
        for (const u of [0, 0.25, 0.5, 0.75, 1]) orientation.frame(u, out, 0);
        assert.equal(f64Allocs, 0);
      } finally {
        globalThis.Float64Array = OrigF64;
      }

      for (const u of [0, 0.25, 0.5, 0.75, 1]) {
        const f = readFrame(orientation, u);
        assert.ok(f.every(Number.isFinite));
        const dotUV: number = f[3]! * f[6]! + f[4]! * f[7]! + f[5]! * f[8]!;
        const dotUN: number = f[3]! * f[9]! + f[4]! * f[10]! + f[5]! * f[11]!;
        assert.ok(Math.abs(dotUV) <= 1e-11);
        assert.ok(Math.abs(dotUN) <= 1e-11);
      }
    }
  });

  test("update edit-and-undo produces bit-exact parity with a fresh compiler", (): void => {
    for (const fixed of [false, true]) {
      const transport: IAutoMovieSweepTransport = makeTransport(8, 2);
      const knots: Float64Array = Float64Array.from([0, 0.5, 1]);
      const orientation: IAutoMovieSweepOrientation = orientSweep({
        transport,
        knots,
        fixed,
      });
      const s: number = Math.SQRT1_2;
      orientation.rotations.set([0, 0, s, s], 4);
      orientation.given[1] = 1;
      orientation.update();
      const probes: number[] = [0, 0.25, 0.5, 0.75, 1];
      const initial = probes.map((u: number) => readFrame(orientation, u));

      // Edit station 1 rotation and turn on station 2.
      orientation.rotations.set([s, 0, 0, s], 4);
      orientation.rotations.set([0, s, 0, s], 8);
      orientation.given[2] = 1;
      orientation.update();
      assert.notDeepEqual(readFrame(orientation, 0.5), initial[2]);

      // Undo back to initial state.
      orientation.rotations.set([0, 0, s, s], 4);
      orientation.given[2] = 0;
      orientation.update();

      const fresh: IAutoMovieSweepOrientation = orientSweep({
        transport,
        knots,
        fixed,
      });
      fresh.rotations.set([0, 0, s, s], 4);
      fresh.given[1] = 1;
      fresh.update();

      for (let i: number = 0; i < probes.length; ++i) {
        assert.deepEqual(readFrame(orientation, probes[i]!), initial[i]);
        assert.deepEqual(readFrame(orientation, probes[i]!), readFrame(fresh, probes[i]!));
      }
    }
  });
});
