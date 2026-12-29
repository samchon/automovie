import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import type { ILoftCollarVertex } from "./ILoftCollarVertex";
import { stitchLoftCollar } from "./stitchLoftCollar";

/** Build a cylindrical ring around Y at `station` with `count` vertices and optional phase offset. */
function makeCylinderRing(
  count: number,
  station: number,
  radius: number,
  phaseOffset: number,
  idStart: number,
  positions: number[],
  normals: number[],
): ILoftCollarVertex[] {
  const ring: ILoftCollarVertex[] = [];
  for (let i: number = 0; i < count; ++i) {
    const turn: number = ((i / count + phaseOffset) % 1 + 1) % 1;
    const angle: number = 2 * Math.PI * turn;
    const nx: number = cosBinary64(angle);
    const nz: number = sinBinary64(angle);
    positions.push(radius * nx, station, radius * nz);
    normals.push(nx, 0, nz);
    ring.push({ id: idStart + i, turn, station });
  }
  return ring;
}

/** Verify every interior edge cancels in opposite directions and boundary edges match ring direction. */
function assertValidAnnulusStrip(
  indices: Int32Array,
  lower: readonly ILoftCollarVertex[],
  upper: readonly ILoftCollarVertex[],
  reverseWinding: boolean,
): void {
  const m: number = lower.length;
  const n: number = upper.length;
  assert.equal(indices.length, 3 * (m + n));
  const counts: Map<string, number> = new Map();
  for (let t: number = 0; t < indices.length; t += 3) {
    const tri: readonly [number, number, number] = [indices[t]!, indices[t + 1]!, indices[t + 2]!];
    for (let e: number = 0; e < 3; ++e) {
      const a: number = tri[e]!;
      const b: number = tri[(e + 1) % 3]!;
      const key: string = `${a}->${b}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  // Every directed edge appears at most once (no duplicate half-edges like zipper's double 3->1).
  for (const [edge, c] of counts) {
    assert.equal(c, 1, `duplicate directed edge ${edge} (${c})`);
  }
  const expectedLower: Set<string> = new Set();
  for (let i: number = 0; i < m; ++i) {
    const a: number = lower[i]!.id;
    const b: number = lower[(i + 1) % m]!.id;
    expectedLower.add(reverseWinding ? `${b}->${a}` : `${a}->${b}`);
  }
  const expectedUpper: Set<string> = new Set();
  for (let j: number = 0; j < n; ++j) {
    const a: number = upper[j]!.id;
    const b: number = upper[(j + 1) % n]!.id;
    expectedUpper.add(reverseWinding ? `${a}->${b}` : `${b}->${a}`);
  }
  let boundaryCount: number = 0;
  for (const edge of counts.keys()) {
    const [a, b] = edge.split("->");
    const rev: string = `${b}->${a}`;
    if (counts.has(rev)) continue;
    ++boundaryCount;
    assert.ok(
      expectedLower.has(edge) || expectedUpper.has(edge),
      `unexpected boundary edge ${edge}`,
    );
  }
  assert.equal(boundaryCount, m + n);
}

describe("stitchLoftCollar", () => {
  test("stitches unequal-count rings across seam wrap with m+n outward manifold triangles", () => {
    const positions: number[] = [];
    const normals: number[] = [];
    // Lower ring has 7 vertices starting at turn 0.82 (wraps across 1 -> 0); upper has 11 vertices offset.
    const lower = makeCylinderRing(7, 2.0, 5.0, 0.82, 0, positions, normals);
    const upper = makeCylinderRing(11, 3.0, 5.0, 0.15, 7, positions, normals);
    // On (cos t, s, sin t), increasing turn rotates clockwise when viewed from +Y, so outward winding needs reverseWinding = true.
    const indices: Int32Array | null = stitchLoftCollar(lower, upper, positions, normals, true);
    assert.ok(indices !== null);
    assertValidAnnulusStrip(indices, lower, upper, true);
  });

  test("rejects inverted stations, non-monotone turns, shared vertex IDs, and flipped 3D normals", () => {
    const positions: number[] = [];
    const normals: number[] = [];
    const lower = makeCylinderRing(6, 2.0, 4.0, 0.0, 0, positions, normals);
    const upper = makeCylinderRing(6, 3.0, 4.0, 0.0, 6, positions, normals);

    // Wrong 3D winding (opposing normals) returns null.
    assert.equal(stitchLoftCollar(lower, upper, positions, normals, false), null);

    // Inverted station order (lower above upper) gives negative 2D chart determinant -> null.
    assert.equal(stitchLoftCollar(upper, lower, positions, normals, true), null);

    // Non-monotone turns on lower ring -> null.
    const swapped = [...lower];
    [swapped[1], swapped[2]] = [swapped[2]!, swapped[1]!];
    assert.equal(stitchLoftCollar(swapped, upper, positions, normals, true), null);

    // Shared vertex ID across rings -> null.
    const overlappingUpper = upper.map((v, k) => (k === 0 ? { ...v, id: lower[0]!.id } : v));
    assert.equal(stitchLoftCollar(lower, overlappingUpper, positions, normals, true), null);

    // Too few vertices (< 3) -> null.
    assert.equal(stitchLoftCollar(lower.slice(0, 2), upper, positions, normals, true), null);
  });
});
