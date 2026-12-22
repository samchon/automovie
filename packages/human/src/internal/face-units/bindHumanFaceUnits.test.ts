import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanFaceUnits } from "./IHumanFaceUnits";
import type { IHumanFaceUnitsBinding } from "./IHumanFaceUnitsBinding";
import type { IHumanFaceUnitsSubdivision } from "./IHumanFaceUnitsSubdivision";
import { bindHumanFaceUnits } from "./bindHumanFaceUnits";
import { subdivideHumanFaceUnits } from "./subdivideHumanFaceUnits";

// Two orthonormal directions spanning a plane tilted against every axis,
// from the Pythagorean triples (3, 4, 5) and (5, 12, 13).
const E1: readonly number[] = [3 / 5, 0, 4 / 5];
const E2: readonly number[] = [
  (-4 / 5) * (5 / 13),
  12 / 13,
  (3 / 5) * (5 / 13),
];
const NORMAL: readonly number[] = [
  E1[1]! * E2[2]! - E1[2]! * E2[1]!,
  E1[2]! * E2[0]! - E1[0]! * E2[2]!,
  E1[0]! * E2[1]! - E1[1]! * E2[0]!,
];
const SPACING: number = 0.003;

/** A point `a` along E1, `b` along E2 and `h` along the normal. */
function place(a: number, b: number, h: number): number[] {
  return [0, 1, 2].map(
    (k: number): number => a * E1[k]! + b * E2[k]! + h * NORMAL[k]!,
  );
}

/**
 * Flat `n` by `n` grids of quads, one per height, facing along the normal. The
 * first `moved` columns' vertices move.
 */
function plane(
  n: number,
  heights: readonly number[],
  moved: number = n + 1,
): IHumanFaceUnits {
  const stride: number = n + 1;
  const count: number = heights.length * stride * stride;
  const positions: number[] = [];
  const polygons: number[] = [];
  const polygonStarts: number[] = [0];
  const indices: number[] = [];
  heights.forEach((height: number, layer: number): void => {
    const at = (i: number, j: number): number =>
      (layer * stride + i) * stride + j;
    for (let i: number = 0; i <= n; ++i)
      for (let j: number = 0; j <= n; ++j) {
        positions.push(...place(i * SPACING, j * SPACING, height));
        if (i < moved) indices.push(at(i, j));
        if (i === n || j === n) continue;
        polygons.push(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1));
        polygonStarts.push(polygons.length);
      }
  });
  return {
    vertexCount: count,
    teethStart: count,
    positions: Float32Array.from(positions),
    polygons: Uint16Array.from(polygons),
    polygonStarts: Uint32Array.from(polygonStarts),
    flags: new Uint8Array(count),
    head: new Float32Array(count).fill(1),
    jaw: new Float32Array(count),
    upperLid: new Float32Array(count),
    lowerLid: new Float32Array(count),
    landmarks: new Map(),
    targets: [
      {
        name: "all",
        pack: "faceunits01",
        indices: Uint16Array.from(indices),
        deltas: new Float32Array(3 * indices.length).fill(0.001),
      },
    ],
  };
}

function bind(
  units: IHumanFaceUnits,
  points: readonly number[],
  normals: readonly number[],
  classes: readonly number[],
): { subdivision: IHumanFaceUnitsSubdivision; binding: IHumanFaceUnitsBinding } {
  const subdivision: IHumanFaceUnitsSubdivision = subdivideHumanFaceUnits(
    units,
    Float64Array.from(units.positions),
    1,
  );
  const binding: IHumanFaceUnitsBinding = bindHumanFaceUnits(
    units,
    subdivision,
    points,
    normals,
    Int32Array.from(classes, (_: number, v: number): number => v),
    Uint8Array.from(classes),
  );
  return { subdivision, binding };
}

/** Where a vertex's shares put it on the region, or null when it is unbound. */
function foot(
  { subdivision, binding }: ReturnType<typeof bind>,
  v: number,
): number[] | null {
  const [start, end] = [binding.starts[v]!, binding.starts[v + 1]!];
  if (start === end) return null;
  assert.equal(end - start, 3);
  const out: number[] = [0, 0, 0];
  let total: number = 0;
  for (let k: number = start; k < end; ++k) {
    const share: number = binding.weights[k]!;
    assert.ok(share >= 0);
    total += share;
    for (let axis: number = 0; axis < 3; ++axis)
      out[axis] =
        out[axis]! +
        share * subdivision.positions[3 * binding.sources[k]! + axis]!;
  }
  assert.ok(Math.abs(total - 1) < 1e-12);
  return out;
}

function close(actual: number[] | null, expected: number[]): void {
  assert.ok(actual !== null);
  const gap: number = Math.hypot(
    ...actual.map((x: number, k: number): number => x - expected[k]!),
  );
  // Float32 rounds the region's positions by at most 4 nm.
  assert.ok(gap < 1e-8, `${gap} m`);
}

describe("bindHumanFaceUnits", (): void => {
  test("a vertex takes its foot on the region, and the border's past it", (): void => {
    const [a, b]: [number, number] = [0.0071, 0.0052];
    const bound = bind(
      plane(4, [0]),
      [...place(a, b, 0.001), ...place(a, b, -0.002), ...place(-0.004, b, 0.001)],
      [...NORMAL, ...NORMAL, ...NORMAL],
      [0, 0, 0],
    );
    close(foot(bound, 0), place(a, b, 0));
    close(foot(bound, 1), place(a, b, 0));
    close(foot(bound, 2), place(0, b, 0));
  });

  test("a vertex passes over a closer wall that faces away from it", (): void => {
    const units: IHumanFaceUnits = plane(4, [0, 0.004]);
    // Turn the upper wall over.
    for (let f: number = 16; f < 32; ++f)
      units.polygons.subarray(4 * f, 4 * f + 4).reverse();
    const point: number[] = place(0.0071, 0.0052, 0.003);
    const bound = bind(
      units,
      [...point, ...point],
      [...NORMAL, ...NORMAL.map((x: number): number => -x)],
      [0, 0],
    );
    close(foot(bound, 0), place(0.0071, 0.0052, 0));
    close(foot(bound, 1), place(0.0071, 0.0052, 0.004));
  });

  test("no vertex binds across the mouth's slit or an eye's", (): void => {
    const units: IHumanFaceUnits = plane(4, [0]);
    // Columns 0 to 2 belong to the head and the upper lid, 3 and 4 to the jaw
    // and the lower lid. Polygons between columns 2 and 3 admit both.
    for (let v: number = 0; v < units.vertexCount; ++v) {
      const lower: boolean = v % 5 >= 3;
      units.jaw[v] = lower ? 1 : 0;
      (lower ? units.lowerLid : units.upperLid)[v] = 1;
    }
    const [low, high]: number[][] = [0.001, 0.011].map(
      (b: number): number[] => place(0.0071, b, 0.001),
    );
    // On each side: unnamed, the head's lip, the jaw's, an upper lid, a lower.
    const classes: number[] = [0, 1, 3, 4, 8];
    const bound = bind(
      units,
      [low!, high!].flatMap((point: number[]): number[] =>
        classes.flatMap((): number[] => point),
      ),
      Array.from({ length: 10 }, (): readonly number[] => NORMAL).flat(),
      [...classes, ...classes],
    );
    const stays = (b: number): number[] => place(0.0071, b, 0);
    [0.001, 0.001, 0.006, 0.001, 0.006, 0.011, 0.009, 0.011, 0.009, 0.011].forEach(
      (b: number, v: number): void => close(foot(bound, v), stays(b)),
    );
  });

  test("a vertex on a part that no target moves stays unbound", (): void => {
    const bound = bind(
      plane(6, [0], 2),
      [...place(0.001, 0.005, 0.001), ...place(0.017, 0.005, 0.001)],
      [...NORMAL, ...NORMAL],
      [0, 0],
    );
    close(foot(bound, 0), place(0.001, 0.005, 0));
    assert.equal(foot(bound, 1), null);
  });
});
