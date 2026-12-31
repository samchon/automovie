import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { transportSweepSpine } from "../../internal/sweep-form/transportSweepSpine";
import type { IAutoMovieSweepTransport } from "./IAutoMovieSweepTransport";

function buildCurvePoints(
  count: number,
  liftZ: number,
  scale: number,
): Float64Array {
  const pts: Float64Array = new Float64Array(3 * count);
  for (let i: number = 0; i < count; ++i) {
    const t: number = i / (count - 1);
    pts[3 * i] = scale * t * 10;
    pts[3 * i + 1] = scale * Math.sin(Math.PI * t) * 2;
    pts[3 * i + 2] = scale * liftZ * Math.sin(2 * Math.PI * t);
  }
  return pts;
}

function readInto(
  fn: (u: number, out: Float64Array, at: number) => void,
  u: number,
  width: number,
): number[] {
  const out: Float64Array = new Float64Array(width + 3);
  out.fill(-999);
  fn(u, out, 2);
  // Sentinel slots outside [at, at + width) remain untouched.
  assert.equal(out[0], -999);
  assert.equal(out[1], -999);
  assert.equal(out[width + 2], -999);
  return Array.from(out.subarray(2, 2 + width));
}

describe("IAutoMovieSweepTransport", (): void => {
  test("update, updateChecked, length, point, tangent and frame satisfy contract across scales and clamped inputs", (): void => {
    for (const scale of [1e-2, 1, 1e2]) {
      const transport: IAutoMovieSweepTransport = transportSweepSpine(6, true);
      transport.points.set(buildCurvePoints(6, 1.5, scale));
      transport.normal.set([0, 0, 1]);
      transport.start.set([1, 0, 0]);
      transport.end.set([1, 0, 0]);

      const checked = transport.updateChecked();
      assert.equal(checked.success, true);
      assert.ok(transport.length() > 10 * scale);

      const p0 = readInto(transport.point, 0, 3);
      const pBefore = readInto(transport.point, -0.5, 3);
      const p1 = readInto(transport.point, 1, 3);
      const pAfter = readInto(transport.point, 1.5, 3);
      assert.deepEqual(pBefore, p0);
      assert.deepEqual(pAfter, p1);

      for (const u of [0, 0.23, 0.5, 0.77, 1]) {
        const pt = readInto(transport.point, u, 3);
        const tan = readInto(transport.tangent, u, 3);
        const fr = readInto(transport.frame, u, 12);
        for (let k: number = 0; k < 3; ++k) {
          assert.ok(Math.abs(fr[k]! - pt[k]!) <= 1e-11 * scale);
          assert.ok(Math.abs(fr[9 + k]! - tan[k]!) <= 1e-11);
        }
        const uLen: number = Math.hypot(fr[3]!, fr[4]!, fr[5]!);
        const vLen: number = Math.hypot(fr[6]!, fr[7]!, fr[8]!);
        const tLen: number = Math.hypot(fr[9]!, fr[10]!, fr[11]!);
        const dotUV: number = fr[3]! * fr[6]! + fr[4]! * fr[7]! + fr[5]! * fr[8]!;
        const dotUT: number = fr[3]! * fr[9]! + fr[4]! * fr[10]! + fr[5]! * fr[11]!;
        assert.ok(Math.abs(uLen - 1) <= 1e-11);
        assert.ok(Math.abs(vLen - 1) <= 1e-11);
        assert.ok(Math.abs(tLen - 1) <= 1e-11);
        assert.ok(Math.abs(dotUV) <= 1e-11);
        assert.ok(Math.abs(dotUT) <= 1e-11);
      }
    }

    // Coincident points fail updateChecked and throw on update.
    const degenerate: IAutoMovieSweepTransport = transportSweepSpine(3, true);
    degenerate.points.set([1, 2, 3, 1, 2, 3, 1, 2, 3]);
    degenerate.normal.set([0, 0, 1]);
    assert.equal(degenerate.updateChecked().success, false);
    assert.throws(() => degenerate.update(), /coincide/);

    // Parallel normal emits warning without failing and selects orthogonal seed.
    const parallelNormal: IAutoMovieSweepTransport = transportSweepSpine(2, true);
    parallelNormal.points.set([0, 0, 0, 0, 0, 5]);
    parallelNormal.normal.set([0, 0, 1]);
    const warnResult = parallelNormal.updateChecked();
    assert.equal(warnResult.success, true);
    assert.equal(warnResult.warnings?.[0]?.path, "$input.spine.normal");
    const wf = readInto(parallelNormal.frame, 0.5, 12);
    assert.ok(Math.abs(Math.hypot(wf[3]!, wf[4]!, wf[5]!) - 1) <= 1e-12);
  });

  test("reuses preallocated buffers across repeated updates and queries, skips reflections on planar spines, and matches fresh after edit/undo", (): void => {
    const transport: IAutoMovieSweepTransport = transportSweepSpine(16, true);
    const planar: Float64Array = buildCurvePoints(16, 0, 1);
    const curved: Float64Array = buildCurvePoints(16, 2, 1);
    const edited: Float64Array = buildCurvePoints(16, 3, 1);
    transport.points.set(planar);
    transport.normal.set([0, 0, 1]);

    // Planar spine skips sampled reflection table allocation.
    const OrigF64 = globalThis.Float64Array;
    let f64Allocs: number = 0;
    const TrackedF64 = new Proxy(OrigF64, {
      construct(target, args, newTarget) {
        ++f64Allocs;
        return Reflect.construct(target, args, newTarget);
      },
    });
    const out: Float64Array = new OrigF64(12);
    try {
      globalThis.Float64Array = TrackedF64;
      transport.update();
      assert.equal(f64Allocs, 0);
      for (const u of [0, 0.13, 0.5, 0.87, 1]) {
        transport.point(u, out, 0);
        transport.tangent(u, out, 0);
        transport.frame(u, out, 0);
      }
      assert.equal(f64Allocs, 0);

      // A nonplanar curve needs the table. It starts with 16 entries per segment and doubles.
      // A segment holds at most 64 steps and its start, so the fourth table always suffices.
      transport.points.set(curved);
      transport.update();
      transport.points.set(edited);
      transport.update();
      const grown: number = f64Allocs;
      assert.ok(grown >= 1 && grown <= 4, `table allocations ${grown}`);

      // Subsequent updates and queries allocate zero Float64Arrays.
      transport.points.set(edited);
      transport.update();
      transport.points.set(curved);
      transport.update();
      for (const u of [0, 0.13, 0.5, 0.87, 1]) {
        transport.point(u, out, 0);
        transport.tangent(u, out, 0);
        transport.frame(u, out, 0);
      }
      assert.equal(f64Allocs, grown);
    } finally {
      globalThis.Float64Array = OrigF64;
    }

    // Edit-then-undo parity against a fresh cold transport.
    const fresh: IAutoMovieSweepTransport = transportSweepSpine(16, true);
    fresh.points.set(curved);
    fresh.normal.set([0, 0, 1]);
    fresh.update();
    assert.equal(transport.length(), fresh.length());
    for (const u of [0, 0.13, 0.37, 0.5, 0.87, 1]) {
      assert.deepEqual(readInto(transport.point, u, 3), readInto(fresh.point, u, 3));
      assert.deepEqual(readInto(transport.tangent, u, 3), readInto(fresh.tangent, u, 3));
      assert.deepEqual(readInto(transport.frame, u, 12), readInto(fresh.frame, u, 12));
    }
  });
});
