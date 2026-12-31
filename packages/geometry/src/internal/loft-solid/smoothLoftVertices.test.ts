import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import { smoothLoftVertices } from "./smoothLoftVertices";

const TURN_CREASED: number = cosBinary64(40 * DEG2RAD);

/** Direct per-neighbor division reference matching pre-optimization smoothing order. */
function smoothDirect(
  positions: ArrayLike<number>,
  normals: ArrayLike<number>,
  ring: readonly number[],
  creased: boolean,
): readonly [number, number, number, number] {
  const px: number = positions[0]!;
  const py: number = positions[1]!;
  const pz: number = positions[2]!;
  const nx: number = normals[0]!;
  const ny: number = normals[1]!;
  const nz: number = normals[2]!;
  let dx: number = 0;
  let dy: number = 0;
  let dz: number = 0;
  let least: number = 1;
  let bx: number = nx;
  let by: number = ny;
  let bz: number = nz;
  const d: number = ring.length;
  for (let k: number = 0; k < d; ++k) {
    const mo: number = 3 * ring[k]!;
    const mx: number = normals[mo]!;
    const my: number = normals[mo + 1]!;
    const mz: number = normals[mo + 2]!;
    const dot: number = nx * mx + ny * my + nz * mz;
    if (dot < least) {
      least = dot;
      bx = mx;
      by = my;
      bz = mz;
    }
    dx += (positions[mo]! - px) / d;
    dy += (positions[mo + 1]! - py) / d;
    dz += (positions[mo + 2]! - pz) / d;
  }
  const isFlat: number = least > TURN_CREASED ? 1 : 0;
  if (creased) {
    const tx: number = ny * bz - nz * by;
    const ty: number = nz * bx - nx * bz;
    const tz: number = nx * by - ny * bx;
    const share: number =
      (dx * tx + dy * ty + dz * tz) / (tx * tx + ty * ty + tz * tz || 1);
    return [(share * tx) / 2, (share * ty) / 2, (share * tz) / 2, isFlat];
  }
  const rise: number = dx * nx + dy * ny + dz * nz;
  return [
    (dx - rise * nx) / 2,
    (dy - rise * ny) / 2,
    (dz - rise * nz) / 2,
    isFlat,
  ];
}

function runSingleVertex(
  positions: ArrayLike<number>,
  normals: ArrayLike<number>,
  ring: readonly number[],
  creased: boolean,
): readonly [number, number, number, number] {
  const moves: Float64Array = new Float64Array(3);
  const flat: Uint8Array = new Uint8Array(1);
  smoothLoftVertices({
    count: 1,
    positions,
    normals,
    nbrOffsets: Int32Array.from([0, ring.length]),
    nbrRaw: Int32Array.from(ring),
    nbrLen: Int32Array.from([ring.length]),
    creased: [creased],
    turnCreased: TURN_CREASED,
    moves,
    flat,
  });
  return [moves[0]!, moves[1]!, moves[2]!, flat[0]!];
}

describe("smoothLoftVertices", () => {
  it("matches direct per-neighbor division bit-for-bit on normal-range power-of-two rings and bounds non-power-of-two rounding", () => {
    for (const degree of [3, 4, 5, 6, 7, 8] as const) {
      const ring: number[] = Array.from({ length: degree }, (_, k) => k + 1);
      const positions: number[] = [0.25, -0.5, 0.75];
      const normals: number[] = [0, 0, 1];
      for (let k: number = 0; k < degree; ++k) {
        const a: number = (2 * Math.PI * k) / degree + 0.13;
        positions.push(
          0.25 + (1.2 + 0.3 * (k % 2)) * Math.cos(a),
          -0.5 + (0.9 + 0.2 * (k % 3)) * Math.sin(a),
          0.75 + 0.15 * (k - degree / 2),
        );
        normals.push(0.1 * Math.cos(a), 0.1 * Math.sin(a), 0.99);
      }
      for (const creased of [false, true]) {
        const actual = runSingleVertex(positions, normals, ring, creased);
        const direct = smoothDirect(positions, normals, ring, creased);
        assert.equal(actual[3], direct[3]);
        if ((degree & (degree - 1)) === 0) {
          for (let c: number = 0; c < 3; ++c)
            assert.ok(
              Object.is(actual[c], direct[c]),
              `d=${degree} creased=${creased} axis=${c}: ${actual[c]} !== ${direct[c]}`,
            );
        } else {
          for (let c: number = 0; c < 3; ++c)
            assert.ok(
              Math.abs(actual[c]! - direct[c]!) <= 8 * Number.EPSILON,
              `d=${degree} creased=${creased} axis=${c}: drift ${Math.abs(actual[c]! - direct[c]!)}`,
            );
        }
      }
    }
  });

  it("handles subnormal, translated, cancellation, and overflow rings with single-pass reads on finite sums", () => {
    // 1. Subnormal-adjacent scale: summing before scaling avoids per-term subnormal loss.
    const tiny: number = powerOfTwo(-1020);
    for (const degree of [3, 4, 6, 8] as const) {
      const ring: number[] = Array.from({ length: degree }, (_, k) => k + 1);
      const positions: number[] = [0, 0, 0];
      const normals: number[] = [0, 0, 1];
      for (let k: number = 0; k < degree; ++k) {
        positions.push((k + 1) * tiny, -(k + 2) * tiny, 0);
        normals.push(0, 0, 1);
      }
      const [mx, my, mz] = runSingleVertex(positions, normals, ring, false);
      const expectedX: number = ((degree + 1) / 4) * tiny;
      const expectedY: number = (-(degree + 3) / 4) * tiny;
      assert.ok(Math.abs(mx - expectedX) <= 2 * tiny);
      assert.ok(Math.abs(my - expectedY) <= 2 * tiny);
      assert.equal(mz, 0);
    }

    // 2. Translation invariance at large offset (+1e6, -1e6, +1e6).
    const baseOffsets: readonly (readonly [number, number, number])[] = [
      [1.25, 0.5, 0.125],
      [-0.75, 1.5, -0.25],
      [-1.5, -0.25, 0.5],
      [0.25, -1.75, 0.25],
      [0.75, 0.75, -0.5],
      [-0.5, -0.5, 0.125],
    ];
    const originPos: number[] = [0, 0, 0, ...baseOffsets.flat()];
    const shiftedPos: number[] = [
      1e6,
      -1e6,
      1e6,
      ...baseOffsets.flatMap(([x, y, z]) => [1e6 + x, -1e6 + y, 1e6 + z]),
    ];
    const flatNormals: number[] = Array.from(
      { length: 7 * 3 },
      (_, i) => (i % 3 === 2 ? 1 : 0),
    );
    const ring6: readonly number[] = [1, 2, 3, 4, 5, 6];
    const originMove = runSingleVertex(originPos, flatNormals, ring6, false);
    const shiftedMove = runSingleVertex(shiftedPos, flatNormals, ring6, false);
    for (let c: number = 0; c < 3; ++c)
      assert.ok(
        Math.abs(originMove[c]! - shiftedMove[c]!) <= 1e-10,
        `translated axis ${c}: ${originMove[c]} vs ${shiftedMove[c]}`,
      );

    // 3. Cancellation ring: opposing large neighbors + small residual stays bounded against exact mean.
    const cancelPos: number[] = [
      0, 0, 0,
      1e4, 0, 0,
      -1e4, 0, 0,
      0.3, -0.6, 0,
      0.6, 0.3, 0,
      0.3, 0.3, 0,
      0, 0, 0,
    ];
    const cancelMove = runSingleVertex(cancelPos, flatNormals, ring6, false);
    // Exact mean displacement is (1.2 / 6, 0, 0) = (0.2, 0, 0); half move is (0.1, 0, 0).
    assert.ok(Math.abs(cancelMove[0] - 0.1) <= 1e-11);
    assert.ok(Math.abs(cancelMove[1]) <= 1e-11);

    // 4. Work-count guard: finite ring reads neighbor positions in one pass (3*(1+d) reads),
    //    whereas overflow fallback positive control (sum overflows binary64) runs the second pass (3*(1+2d) reads).
    let finitePosReads: number = 0;
    const trackedFinite = new Proxy(originPos, {
      get(target, prop, receiver): unknown {
        if (typeof prop === "string" && Number.isInteger(Number(prop)))
          ++finitePosReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    runSingleVertex(trackedFinite, flatNormals, ring6, false);
    assert.equal(
      finitePosReads,
      3 * (1 + ring6.length),
      `expected single-pass position reads (${3 * (1 + ring6.length)}), got ${finitePosReads}`,
    );

    // Overflow positive control: 6 neighbors at +1e308 overflow dx to Infinity and trigger fallback.
    const hugePos: number[] = [
      0, 0, 0,
      1e308, 0, 0,
      1e308, 0, 0,
      1e308, 0, 0,
      1e308, 0, 0,
      1e308, 0, 0,
      1e308, 0, 0,
    ];
    let overflowPosReads: number = 0;
    const trackedHuge = new Proxy(hugePos, {
      get(target, prop, receiver): unknown {
        if (typeof prop === "string" && Number.isInteger(Number(prop)))
          ++overflowPosReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const hugeMove = runSingleVertex(trackedHuge, flatNormals, ring6, false);
    const hugeDirect = smoothDirect(hugePos, flatNormals, ring6, false);
    assert.ok(Math.abs(hugeMove[0]) < Infinity);
    assert.ok(Object.is(hugeMove[0], hugeDirect[0]));
    assert.equal(overflowPosReads, 3 * (1 + 2 * ring6.length));
  });
});
