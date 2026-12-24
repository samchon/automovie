import type { AutoMovieSkinJoint } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanSkinSubStageProfile } from "../skin-rig/IHumanSkinSubStageProfile";
import type { IHumanBodyWeightBinding } from "./IHumanBodyWeightBinding";
import { createHumanBodyWeightDenseRows } from "./createHumanBodyWeightDenseRows";
import { inpaintHumanBodyWeights } from "./inpaintHumanBodyWeights";

const PALETTE: readonly AutoMovieSkinJoint[] = ["hips", "spine", "chest"];

/** A mesh with one anchored unit row per vertex, or an empty one where null. */
function bind(
  positions: readonly number[],
  indices: readonly number[],
  slots: readonly (number | null)[],
  coincident?: Int32Array,
): IHumanBodyWeightBinding {
  const count: number = positions.length / 3;
  const boneIndices: number[] = new Array<number>(4 * count).fill(0);
  const weights: number[] = new Array<number>(4 * count).fill(0);
  slots.forEach((slot: number | null, v: number): void => {
    if (slot === null) return;
    boneIndices[4 * v] = slot;
    weights[4 * v] = 1;
  });
  return {
    positions,
    indices,
    normals: [],
    jointPositions: new Map(),
    coincident:
      coincident ??
      Int32Array.from({ length: count }, (_: unknown, v: number): number => v),
    palette: PALETTE,
    paletteIndex: new Map(
      PALETTE.map((joint: AutoMovieSkinJoint, i: number): [AutoMovieSkinJoint, number] => [joint, i]),
    ),
    boneIndices,
    weights,
    rows: createHumanBodyWeightDenseRows(count),
  };
}

/** One filled row over the palette. */
function read({ rows }: IHumanBodyWeightBinding, vertex: number): number[] {
  const out: number[] = new Array<number>(PALETTE.length).fill(0);
  const from: number = rows.starts[vertex]!;
  assert.ok(from >= 0, `Vertex ${vertex} has no row`);
  for (let k: number = from; k < from + rows.counts[vertex]!; ++k)
    out[rows.slots[k]!] = rows.weights[k]!;
  return out;
}

const SQUARE: readonly number[] = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0, 0, 0, 0];
const FAN: readonly number[] = [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4];

test("the centre of a symmetric square takes the mean and the boundary keeps its rows", (): void => {
  const input: IHumanBodyWeightBinding = bind(SQUARE, FAN, [0, 1, 1, 0, null]);
  inpaintHumanBodyWeights(input, [4]);
  const [first, second] = read(input, 4);
  assert.ok(Math.abs(first! - 0.5) < 1e-12);
  assert.ok(Math.abs(second! - 0.5) < 1e-12);
  for (let v: number = 0; v < 4; ++v) assert.equal(input.rows.starts[v], -1);
});

test("a matched row and an anchored row bound the solve alike", (): void => {
  const anchored: IHumanBodyWeightBinding = bind(SQUARE, FAN, [0, 1, 2, 0, null]);
  inpaintHumanBodyWeights(anchored, [4]);
  const matched: IHumanBodyWeightBinding = bind(SQUARE, FAN, [null, null, null, null, null]);
  const slots: readonly number[] = [0, 1, 2, 0];
  slots.forEach((slot: number, v: number): void => {
    matched.rows.starts[v] = v;
    matched.rows.counts[v] = 1;
    matched.rows.slots[v] = slot;
    matched.rows.weights[v] = 1;
  });
  matched.rows.length = 4;
  inpaintHumanBodyWeights(matched, [4]);
  assert.deepEqual(read(matched, 4), read(anchored, 4));
});

test("the energy weighs stiffness and its bilaplacian as the reference code does", (): void => {
  // A strip of unit right triangles has the free vertices 1 and 2 between
  // the fixed 0, 3, 4 and 5. Minimize the assembled energy independently:
  // L = 2 cotmatrix with halved cotangents, M the mixed Voronoi areas and
  // Q = -L + L M^-1 L, solving the two free rows by Cramer's rule.
  const positions: readonly number[] = [
    0, 0, 0, 1, 0, 0, 2, 0, 0, 3, 0, 0, 0, 1, 0, 3, 1, 0, 1, 1, 0, 2, 1, 0,
  ];
  const indices: readonly number[] = [
    0, 1, 4, 1, 6, 4, 1, 2, 6, 2, 7, 6, 2, 3, 7, 3, 5, 7,
  ];
  const n: number = 8;
  const stiffness: number[][] = Array.from({ length: n }, (): number[] => new Array<number>(n).fill(0));
  const mass: number[] = new Array<number>(n).fill(0);
  for (let t: number = 0; t < indices.length; t += 3)
    for (let k: number = 0; k < 3; ++k) {
      const [a, b, c] = [0, 1, 2].map((j: number): number => indices[t + ((k + j) % 3)]!) as [number, number, number];
      const u: number[] = [0, 1].map((j: number): number => positions[3 * b + j]! - positions[3 * a + j]!);
      const v: number[] = [0, 1].map((j: number): number => positions[3 * c + j]! - positions[3 * a + j]!);
      const cotangent: number = (u[0]! * v[0]! + u[1]! * v[1]!) / Math.abs(u[0]! * v[1]! - u[1]! * v[0]!);
      stiffness[b]![c]! -= cotangent;
      stiffness[c]![b]! -= cotangent;
      stiffness[b]![b]! += cotangent;
      stiffness[c]![c]! += cotangent;
      // A right triangle's Voronoi region: half at the right angle, a
      // quarter at each other corner.
      mass[a]! += Math.abs(cotangent) < 1e-12 ? 0.25 : 0.125;
    }
  const q = (i: number, j: number): number =>
    stiffness[i]![j]! +
    stiffness[i]!.reduce(
      (sum: number, value: number, k: number): number => sum + (value * stiffness[k]![j]!) / mass[k]!,
      0,
    );
  const slots: readonly (number | null)[] = [0, null, null, 1, 0, 1, 2, 2];
  const input: IHumanBodyWeightBinding = bind(positions, indices, slots);
  inpaintHumanBodyWeights(input, [1, 2]);
  const solved: number[][] = [[], []];
  for (let slot: number = 0; slot < 3; ++slot) {
    const rhs = (i: number): number =>
      -slots.reduce<number>(
        (sum: number, own: number | null, j: number): number => sum + (own === slot ? q(i, j) : 0),
        0,
      );
    const determinant: number = q(1, 1) * q(2, 2) - q(1, 2) * q(2, 1);
    solved[0]!.push(Math.max(0, (rhs(1) * q(2, 2) - q(1, 2) * rhs(2)) / determinant));
    solved[1]!.push(Math.max(0, (q(1, 1) * rhs(2) - q(2, 1) * rhs(1)) / determinant));
  }
  for (const [i, vertex] of [1, 2].entries()) {
    const sum: number = solved[i]!.reduce((a: number, b: number): number => a + b);
    read(input, vertex).forEach((weight: number, slot: number): void => {
      assert.ok(
        Math.abs(weight - solved[i]![slot]! / sum) < 1e-12,
        `Vertex ${vertex} on ${PALETTE[slot]}: ${weight}, expected ${solved[i]![slot]! / sum}`,
      );
    });
  }
});

/** Reflection in the centre of a thin interior edge exchanges the two boundary influences. */
test("a thin symmetric patch keeps two distinct centre rows", (): void => {
  const half: number = 0.01;
  const gap: number = 1e-7;
  const input: IHumanBodyWeightBinding = bind(
    [
      -half, -half, 0, half, -half, 0, half, half, 0, -half, half, 0,
      -gap, 0, 0, gap, 0, 0,
    ],
    [0, 1, 4, 1, 5, 4, 1, 2, 5, 2, 3, 5, 3, 4, 5, 3, 0, 4],
    [0, 1, 1, 0, null, null],
  );
  inpaintHumanBodyWeights(input, [4, 5]);
  const left: number[] = read(input, 4);
  const right: number[] = read(input, 5);
  // A rotation of half a turn leaves the triangulation unchanged. Compare
  // to the precision of a stored float skin weight.
  assert.ok(Math.abs(left[0]! - right[1]!) < 2 ** -24);
  assert.ok(Math.abs(left[1]! - right[0]!) < 2 ** -24);
  assert.ok(left[0]! > 0.5 && left[0]! < 1);
});

test("a large fan grows one row of stiffness products independently of unrelated vertices", (): void => {
  const spokes: number = 96;
  const count: number = 4096;
  const positions: number[] = new Array<number>(3 * count).fill(0);
  const indices: number[] = [];
  const slots: (number | null)[] = new Array<number | null>(count).fill(0);
  slots[0] = null;
  for (let i: number = 0; i < spokes; ++i) {
    const angle: number = 2 * Math.PI * i / spokes;
    const v: number = 1 + i;
    positions[3 * v] = Math.cos(angle);
    positions[3 * v + 1] = Math.sin(angle);
    indices.push(0, v, 1 + (v % spokes));
    slots[v] = i % 3;
  }
  const input: IHumanBodyWeightBinding = bind(positions, indices, slots);
  let bytes: number = 0;
  inpaintHumanBodyWeights(input, [0], (entry: IHumanSkinSubStageProfile): void => {
    bytes = entry.counts!.quadraticRowBytes!;
  });
  // A one-spoke rotation permutes the three boundary channels. The
  // unique central value is their mean. Allow 1e-12 per unit for trig
  // roundoff and the two reductions over 96 nearly equal sectors.
  for (const weight of read(input, 0)) assert.ok(Math.abs(weight - 1 / 3) < 1e-12);
  // One integer and one double per touched column with <2x growth slack.
  assert.ok(bytes >= (spokes + 1) * 12 && bytes < (spokes + 1) * 24);
});

test("welded fans keep independent boundary means across empty stiffness rows", (): void => {
  // Fourfold symmetry and linearity give the arithmetic mean at each centre.
  // The first fan has two copies of its centre and a collapsed triangle
  // touching vertex 6. Its otherwise isolated row contributes no stiffness.
  const input: IHumanBodyWeightBinding = bind(
    [
      -1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0, 0, 0, 0, 0, 0, 0,
      0, 2, 0,
      3, -1, 0, 5, -1, 0, 5, 1, 0, 3, 1, 0, 4, 0, 0,
    ],
    [
      4, 5, 6, 0, 1, 4, 7, 8, 11, 1, 2, 5, 8, 9, 11,
      2, 3, 4, 9, 10, 11, 3, 0, 5, 10, 7, 11,
    ],
    [1, 0, 0, 0, null, null, 2, 2, 2, 2, 2, null],
    Int32Array.of(0, 1, 2, 3, 4, 4, 6, 7, 8, 9, 10, 11),
  );
  inpaintHumanBodyWeights(input, [11, 4]);
  assert.deepEqual(read(input, 11), [0, 0, 1]);
  assert.equal(input.rows.counts[5], 0);
  assert.equal(input.rows.counts[6], 0);
  const centre: number[] = read(input, 4);
  [0.75, 0.25, 0].forEach((expected: number, slot: number): void =>
    assert.ok(Math.abs(centre[slot]! - expected) < 1e-12),
  );
});

test("a piece of skin that no weight reaches follows the nearest weighted vertex", (): void => {
  // A triangle on its own, 2 to the right of the square's corner on the spine.
  const positions: readonly number[] = [...SQUARE, 3, 1, 0, 4, 1, 0, 3, 2, 0];
  const indices: readonly number[] = [...FAN, 5, 6, 7];
  const square: IHumanBodyWeightBinding = bind(
    positions, indices, [0, 1, 1, 0, null, null, null, null],
  );
  // One influence in two slots is one entry of the row.
  const input: IHumanBodyWeightBinding = {
    ...square,
    boneIndices: Array.from(square.boneIndices).fill(1, 8, 10).fill(2, 10, 11),
    weights: Array.from(square.weights).fill(0.25, 8, 10).fill(0.5, 10, 11),
  };
  inpaintHumanBodyWeights(input, [4, 7, 5, 6]);
  assert.deepEqual(input.rows.borrowed, [5, 6, 7]);
  for (const v of [5, 6, 7]) assert.deepEqual(read(input, v), [0, 0.5, 0.5]);
  assert.ok(read(input, 4)[0]! > 0);

  const alone: IHumanBodyWeightBinding = bind([0, 0, 0, 1, 0, 0, 0, 1, 0], [0, 1, 2], [null, null, null]);
  inpaintHumanBodyWeights(alone, [0, 1, 2]);
  assert.deepEqual(alone.rows.borrowed, []);
  assert.deepEqual([...alone.rows.starts], [-1, -1, -1]);
});

test("the solve's work does not grow with unrelated triangles", (): void => {
  function count(extra: number): Readonly<Record<string, number>> {
    const positions: number[] = [...SQUARE];
    const indices: number[] = [...FAN];
    const slots: (number | null)[] = [0, 1, 1, 0, null];
    for (let t: number = 0; t < extra; ++t) {
      const x: number = 20 + 3 * t;
      const v: number = slots.push(0, 0, 0) - 3;
      positions.push(x, 0, 0, x + 1, 0, 0, x, 1, 0);
      indices.push(v, v + 1, v + 2);
    }
    let counts: Readonly<Record<string, number>> | undefined;
    inpaintHumanBodyWeights(
      bind(positions, indices, slots),
      [4],
      (entry: IHumanSkinSubStageProfile): void => {
        counts = entry.counts;
      },
    );
    assert.ok(counts !== undefined);
    return counts;
  }
  const base: Readonly<Record<string, number>> = count(0);
  assert.equal(base.activeVertices, 5);
  assert.deepEqual(count(120), base);
});
