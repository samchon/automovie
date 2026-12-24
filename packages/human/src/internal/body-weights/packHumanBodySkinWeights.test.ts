import type { AutoMovieSkinJoint } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanBodyWeightDenseRows } from "./IHumanBodyWeightDenseRows";
import { createHumanBodyWeightDenseRows } from "./createHumanBodyWeightDenseRows";
import { packHumanBodySkinWeights } from "./packHumanBodySkinWeights";

/** One row per vertex, by joint. */
function rowsOf(
  palette: readonly AutoMovieSkinJoint[],
  entries: readonly (readonly (readonly [AutoMovieSkinJoint, number])[])[],
): IHumanBodyWeightDenseRows {
  const rows: IHumanBodyWeightDenseRows = createHumanBodyWeightDenseRows(entries.length);
  entries.forEach((row, v: number): void => {
    rows.starts[v] = rows.length;
    rows.counts[v] = row.length;
    for (const [joint, weight] of row) {
      rows.slots[rows.length] = palette.indexOf(joint);
      rows.weights[rows.length++] = weight;
    }
  });
  return rows;
}

function indexOf(
  palette: readonly AutoMovieSkinJoint[],
): Map<AutoMovieSkinJoint, number> {
  return new Map(palette.map(
    (name: AutoMovieSkinJoint, i: number): [AutoMovieSkinJoint, number] => [name, i],
  ));
}

/** Pack rows, every vertex on its own unless told otherwise. */
function pack(
  palette: readonly AutoMovieSkinJoint[],
  entries: Parameters<typeof rowsOf>[1],
  slots: 4 | 8 = 4,
  coincident: Int32Array = Int32Array.from(entries, (_, v) => v),
): ReturnType<typeof packHumanBodySkinWeights> {
  return packHumanBodySkinWeights({
    coincident, palette, paletteIndex: indexOf(palette), rows: rowsOf(palette, entries), slots,
  });
}

for (const slots of [4, 8] as const)
  test(`one joint fills the first of ${slots} influences and seam copies take their first's`, (): void => {
    const { boneIndices, weights } = pack(
      ["hips", "spine"], [[["hips", 1]], [], [["spine", 1]]], slots, Int32Array.of(0, 0, 2),
    );
    assert.equal(boneIndices.length, slots * 3);
    for (let v: number = 0; v < 3; ++v) {
      assert.equal(boneIndices[slots * v], Number(v === 2));
      for (let k: number = 0; k < slots; ++k) assert.equal(weights[slots * v + k], Number(k === 0));
    }
  });

/** A fourth influence changing identity must approach zero on both sides of the boundary. */
test("a non-mirrored tie at the fourth slot keeps neighbouring rows continuous", (): void => {
  const { weights } = pack(
    ["hips", "spine", "chest", "rightShoulder", "rightUpperArm"],
    [-1e-8, 1e-8].map((offset: number) => [
      ["hips", 0.4],
      ["spine", 0.25],
      ["chest", 0.15],
      ["rightShoulder", 0.1 + offset],
      ["rightUpperArm", 0.1 - offset],
    ]),
  );
  for (const start of [0, 4]) {
    const sum: number = weights.slice(start, start + 4).reduce((a: number, b: number): number => a + b);
    assert.ok(Math.abs(sum - 1) < 1e-12);
    assert.ok(weights[start + 3]! < 1e-6);
  }
});

/** Scores with a tiny but nonzero spread still have a well-defined simplex projection. */
test("nearly equal influences retain their support after rescaling", (): void => {
  const palette: AutoMovieSkinJoint[] = ["hips", "spine", "chest", "neck", "rightShoulder", "rightUpperArm"];
  const row: [AutoMovieSkinJoint, number][] = [];
  for (let i: number = 1; i <= 5; i++)
    row.push([palette[i]!, 0.2 + (3 - i) * 2 ** -36]);
  const { boneIndices, weights } = pack(palette, [row]);
  // Dyadic spacing leaves excesses in the exact ratio 4 : 3 : 2 : 1.
  assert.deepEqual(boneIndices, [1, 2, 3, 4]);
  for (let i: number = 0; i < 4; ++i)
    assert.ok(Math.abs(weights[i]! - (4 - i) / 10) < 1e-12);
});

test("a symmetric pair tied across the fourth slot leaves the midline symmetric", (): void => {
  const { boneIndices } = pack(["hips", "spine", "chest", "leftShoulder", "rightShoulder"], [[
    ["hips", 0.4], ["spine", 0.25], ["chest", 0.15],
    ["leftShoulder", 0.1], ["rightShoulder", 0.1],
  ]]);
  assert.ok(boneIndices.every((index: number): boolean => index < 3));
});

test("a vertex that follows no joint is refused by its number", (): void => {
  for (const row of [[], [["hips", 0]], [["hips", 1e-13]]] as const)
    assert.throws(() => pack(["hips"], [[["hips", 1]], row]), /Vertex 1/u);
});
