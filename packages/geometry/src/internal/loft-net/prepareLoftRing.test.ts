import assert from "node:assert/strict";
import { test } from "vitest";

import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { createLoftRingWorkspace } from "./createLoftRingWorkspace";
import { faceLoftRing } from "./faceLoftRing";
import { prepareLoftRing } from "./prepareLoftRing";
import { readLoftRing } from "./readLoftRing";

test("prepared loft ring matches readLoftRing across open and folded tangent steps while reading neighbor positions once", (): void => {
  const rim = [[1, 0.1, 0.2], [0.3, 1.1, -0.1], [-0.9, 0.4, 0.1], [-0.2, -1, 0]] as const;
  const rawPositions = Float64Array.from([[0.05, -0.04, 0.02], ...rim].flat());
  const normals = Float64Array.from([[0, 0, 1], [0.6, 0, 0.8], [0, 0, 1], [0, -0.6, 0.8], [0, 0, 1]].flat());
  const sides = rim.flatMap((_, i) => [i + 1, ((i + 1) % rim.length) + 1]);
  const facing = faceLoftRing({ normals, vertex: 0, sides });
  // Orthonormal tilted tangent frame.
  const s: readonly [number, number, number] = [0.6, 0.8, 0];
  const t: readonly [number, number, number] = [-0.48, 0.36, 0.8];
  const from: readonly [number, number, number] = [rawPositions[0]!, rawPositions[1]!, rawPositions[2]!];
  const round: number = 0.1;

  let positionReads: number = 0;
  const countedPositions: ArrayLike<number> = new Proxy(rawPositions, {
    get(target, prop, receiver) {
      if (typeof prop === "string" && /^\d+$/u.test(prop)) ++positionReads;
      return Reflect.get(target, prop, receiver);
    },
  });

  const ring = prepareLoftRing({
    positions: countedPositions,
    facing,
    from,
    axes: [s, t],
    sides,
    round,
  });
  const setupReads: number = positionReads;
  assert.equal(setupReads, 24, `expected 24 setup reads (4 faces * 6 coords), got ${setupReads}`);

  // 24 probes across interior and folded (outside-rim) steps read zero additional positions.
  const probes: readonly (readonly [number, number])[] = Array.from(
    { length: 24 },
    (_, i) => [(i - 10) * 0.13, ((i % 6) - 2.5) * 0.35],
  );
  for (const [u, v] of probes) {
    const at: readonly [number, number, number] = [
      from[0] + u * s[0] + v * t[0],
      from[1] + u * s[1] + v * t[1],
      from[2] + u * s[2] + v * t[2],
    ];
    const refFull = readLoftRing({
      positions: rawPositions,
      facing,
      at,
      axes: [s, t],
      sides,
      round,
    });
    const gotFull = ring.full(u, v);
    const gotSum: number = ring.sum(u, v);
    assert.ok(
      Math.abs(gotSum - refFull[0]) <= 1e-12 * (1 + Math.abs(refFull[0])),
      `sum mismatch at (${u},${v}): ${gotSum} vs ${refFull[0]}`,
    );
    for (let k: number = 0; k < 6; ++k) {
      assert.ok(
        Math.abs(gotFull[k]! - refFull[k]!) <= 1e-12 * (1 + Math.abs(refFull[k]!)),
        `entry ${k} mismatch at (${u},${v}): ${gotFull[k]} vs ${refFull[k]}`,
      );
    }
  }
  // Pre-fix called readLoftRing 24 times reading 24 * 24 = 576 position entries; prepared ring reads 0 after setup.
  assert.equal(positionReads, setupReads);
});

test("prepared loft ring falls back to direct differences when expanded edge sum cancels near a neighbor", (): void => {
  const d: number = 2 ** -30;
  const positions = Float64Array.from([0, 0, 0, 1, 0, 0, 1, d, 0]);
  const facing = Float64Array.from([0, 0, 1]);
  const sides = [1, 2];
  const round: number = d * d;
  const axes = [[1, 0, 0], [0, 1, 0]] as const;
  const ring = prepareLoftRing({ positions, facing, from: [0, 0, 0], axes, sides, round });
  const ref = readLoftRing({ positions, facing, at: [1, 0, 0], axes, sides, round });
  const gotSum: number = ring.sum(1, 0);
  const gotFull = ring.full(1, 0);
  assert.ok(Math.abs(ref[0] - 1 / 3) <= 1e-12, `oracle expected 1/3, got ${ref[0]}`);
  assert.ok(Math.abs(gotSum - ref[0]) <= 1e-12, `sum cancellation: ${gotSum} vs ${ref[0]}`);
  for (let k: number = 0; k < 6; ++k) {
    assert.ok(
      Math.abs(gotFull[k]! - ref[k]!) <= 1e-10 * (1 + Math.abs(ref[k]!)),
      `full[${k}] mismatch: ${gotFull[k]} vs ${ref[k]}`,
    );
  }
});

test("prepared loft ring normalizes extreme scales before squaring and reuses workspace buffers across moves", (): void => {
  const rim = [[1, 0.1, 0.2], [0.3, 1.1, -0.1], [-0.9, 0.4, 0.1], [-0.2, -1, 0]] as const;
  const normals = Float64Array.from([[0, 0, 1], [0.6, 0, 0.8], [0, 0, 1], [0, -0.6, 0.8], [0, 0, 1]].flat());
  const sides = rim.flatMap((_, i) => [i + 1, ((i + 1) % rim.length) + 1]);
  const facing = faceLoftRing({ normals, vertex: 0, sides });
  const axes = [[0.6, 0.8, 0], [-0.48, 0.36, 0.8]] as const;
  const unitPositions = Float64Array.from([[0.05, -0.04, 0.02], ...rim].flat());
  const unitRing = prepareLoftRing({
    positions: unitPositions,
    facing,
    from: [0.05, -0.04, 0.02],
    axes,
    sides,
    round: 0.1,
  });
  const unitFull = unitRing.full(0.15, -0.1);
  const unitSum: number = unitRing.sum(0.15, -0.1);

  for (const exponent of [-400, 200]) {
    const h: number = powerOfTwo(exponent);
    const scaledPositions = Float64Array.from(unitPositions, (value) => value * h);
    const scaledRing = prepareLoftRing({
      positions: scaledPositions,
      facing,
      from: [0.05 * h, -0.04 * h, 0.02 * h],
      axes,
      sides,
      round: 0.1 * h * h,
    });
    const gotSum: number = scaledRing.sum(0.15 * h, -0.1 * h);
    const gotFull = scaledRing.full(0.15 * h, -0.1 * h);
    assert.ok(Math.abs(gotSum - unitSum) <= 1e-12 * (1 + Math.abs(unitSum)));
    assert.ok(Math.abs(gotFull[0]! - unitFull[0]!) <= 1e-12 * (1 + Math.abs(unitFull[0]!)));
    assert.ok(Math.abs(gotFull[1]! * h - unitFull[1]!) <= 1e-12 * (1 + Math.abs(unitFull[1]!)));
    assert.ok(Math.abs(gotFull[2]! * h - unitFull[2]!) <= 1e-12 * (1 + Math.abs(unitFull[2]!)));
    assert.ok(Math.abs(gotFull[3]! * h * h - unitFull[3]!) <= 1e-12 * (1 + Math.abs(unitFull[3]!)));
    assert.ok(Math.abs(gotFull[4]! * h * h - unitFull[4]!) <= 1e-12 * (1 + Math.abs(unitFull[4]!)));
    assert.ok(Math.abs(gotFull[5]! * h * h - unitFull[5]!) <= 1e-12 * (1 + Math.abs(unitFull[5]!)));
  }

  // Workspace skips coefficient allocation on zero-slope rings and reuses one buffer across repeated moves.
  const NativeF64 = globalThis.Float64Array;
  let f64Bytes: number = 0;
  const CountedF64 = new Proxy(NativeF64, {
    construct(target, args, newTarget): Float64Array {
      const arr = Reflect.construct(target, args, newTarget) as Float64Array;
      f64Bytes += arr.byteLength;
      return arr;
    },
  });
  globalThis.Float64Array = CountedF64;
  try {
    const work = createLoftRingWorkspace();
    const initBytes: number = f64Bytes;
    const symPositions = NativeF64.from([0, 0, 0, 1, 0, 0, 0, 1, 0, -1, 0, 0, 0, -1, 0]);
    const symFacing = NativeF64.from([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]);
    const symSides = [1, 2, 2, 3, 3, 4, 4, 1];
    f64Bytes = 0;
    const symOut = work.probeZero(symPositions, symFacing, [0, 0, 0], [[1, 0, 0], [0, 1, 0]], symSides, 0.1);
    assert.ok(Math.abs(symOut[1]!) <= 1e-15 && Math.abs(symOut[2]!) <= 1e-15);
    assert.equal(f64Bytes, 0, `zero-slope probe allocated ${f64Bytes} Float64 bytes`);
    assert.ok(initBytes <= 64, `workspace init allocated ${initBytes} bytes`);

    work.probeZero(unitPositions, facing, [0.05, -0.04, 0.02], axes, sides, 0.1);
    work.prepare();
    const firstGrowBytes: number = f64Bytes;
    assert.equal(firstGrowBytes, 4 * 8 * 8);
    f64Bytes = 0;
    for (let repeat: number = 0; repeat < 8; ++repeat) {
      work.probeZero(unitPositions, facing, [0.05, -0.04, 0.02], axes, sides, 0.1);
      work.prepare();
      assert.ok(Math.abs(work.sum(0.15, -0.1) - unitSum) <= 1e-12);
    }
    assert.equal(f64Bytes, 0, `repeated moves allocated ${f64Bytes} Float64 bytes`);
  } finally {
    globalThis.Float64Array = NativeF64;
  }
});
