import assert from "node:assert/strict";
import { test } from "vitest";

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
