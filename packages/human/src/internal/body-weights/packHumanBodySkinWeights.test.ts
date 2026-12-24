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

for (const slots of [4, 8] as const)
  test(`repacking to ${slots} influences in place preserves unread rows and seam copies`, (): void => {
    const stride: number = slots === 8 ? 4 : 8;
    const weights: number[] = new Array<number>(stride * 3).fill(0);
    const boneIndices: number[] = new Array<number>(stride * 3).fill(0);
    weights[2 * stride] = 1;
    weights[stride] = 1;
    weights[0] = 1;
    boneIndices[2 * stride] = 1;
    const palette: AutoMovieSkinJoint[] = ["hips", "spine"];
    const unbound: readonly number[] = packHumanBodySkinWeights({
      coincident: Int32Array.of(0, 0, 2),
      palette,
      paletteIndex: indexOf(palette),
      boneIndices,
      weights,
      slots,
    });
    assert.deepEqual(unbound, []);
    assert.equal(boneIndices.length, slots * 3);
    assert.equal(weights.length, slots * 3);
    for (let v: number = 0; v < 3; ++v) {
      // A single rigid influence is the exact simplex vertex.
      assert.equal(boneIndices[slots * v], Number(v === 2));
      for (let k: number = 0; k < slots; ++k)
        assert.equal(weights[slots * v + k], Number(k === 0));
    }
  });

/** A fourth influence changing identity must approach zero on both sides of the boundary. */
test("a non-mirrored tie at the fourth slot keeps neighbouring rows continuous", (): void => {
  const palette: AutoMovieSkinJoint[] = ["hips", "spine", "chest", "rightShoulder", "rightUpperArm"];
  const weights: number[] = [1, 0, 0, 0, 1, 0, 0, 0];
  const boneIndices: number[] = new Array<number>(8).fill(0);
  packHumanBodySkinWeights({
    coincident: Int32Array.of(0, 1),
    palette,
    paletteIndex: indexOf(palette),
    weights,
    boneIndices,
    rows: rowsOf(palette, [-1e-8, 1e-8].map((offset: number) => [
      ["hips", 0.4],
      ["spine", 0.25],
      ["chest", 0.15],
      ["rightShoulder", 0.1 + offset],
      ["rightUpperArm", 0.1 - offset],
    ])),
  });
  for (const start of [0, 4]) {
    const sum: number = weights.slice(start, start + 4).reduce((a: number, b: number): number => a + b);
    assert.ok(Math.abs(sum - 1) < 1e-12);
    assert.ok(weights[start + 3]! < 1e-6);
  }
});

/** Scores with a tiny but nonzero spread still have a well-defined simplex projection. */
test("nearly equal influences retain their support after rescaling", (): void => {
  const palette: AutoMovieSkinJoint[] = ["hips", "spine", "chest", "neck", "rightShoulder", "rightUpperArm"];
  const weights: number[] = [1, 0, 0, 0];
  const boneIndices: number[] = [1, 0, 0, 0];
  const row: [AutoMovieSkinJoint, number][] = [];
  for (let i: number = 1; i <= 5; i++)
    row.push([palette[i]!, 0.2 + (3 - i) * 2 ** -36]);
  packHumanBodySkinWeights({
    coincident: Int32Array.of(0),
    palette,
    paletteIndex: indexOf(palette),
    weights,
    boneIndices,
    rows: rowsOf(palette, [row]),
  });
  // Dyadic spacing leaves excesses in the exact ratio 4 : 3 : 2 : 1.
  assert.deepEqual(boneIndices, [1, 2, 3, 4]);
  for (let i: number = 0; i < 4; ++i)
    assert.ok(Math.abs(weights[i]! - (4 - i) / 10) < 1e-12);
});

test("a symmetric pair tied across the fourth slot leaves the midline symmetric", (): void => {
  const palette: AutoMovieSkinJoint[] = ["hips", "spine", "chest", "leftShoulder", "rightShoulder"];
  const boneIndices: number[] = [0, 0, 0, 0];
  packHumanBodySkinWeights({
    coincident: Int32Array.of(0),
    palette,
    paletteIndex: indexOf(palette),
    weights: [1, 0, 0, 0],
    boneIndices,
    rows: rowsOf(palette, [[
      ["hips", 0.4], ["spine", 0.25], ["chest", 0.15],
      ["leftShoulder", 0.1], ["rightShoulder", 0.1],
    ]]),
  });
  assert.ok(boneIndices.every((index: number): boolean => index < 3));
});

test("a vertex that follows no joint is named by its number and tied to the hips", (): void => {
  const palette: AutoMovieSkinJoint[] = ["spine", "hips", "chest", "leftHand"];
  const empty: readonly (readonly (readonly [AutoMovieSkinJoint, number])[])[] = [
    [], [["chest", 0]], [["chest", 1e-10]], [["chest", 1e-10], ["leftHand", 1e-10]],
  ];
  const check = (rows: IHumanBodyWeightDenseRows | undefined, second: number): void => {
    // The third vertex is a seam copy of the second and stays with it.
    const boneIndices: number[] = [3, 0, 0, 0, 3, 0, 0, 0, 3, 0, 0, 0];
    const weights: number[] = [1, 0, 0, 0, second, 0, 0, 0, second, 0, 0, 0];
    const unbound: readonly number[] = packHumanBodySkinWeights({
      coincident: Int32Array.of(0, 1, 1), palette, paletteIndex: indexOf(palette),
      boneIndices, weights, ...(rows && { rows }),
    });
    assert.deepEqual(unbound, [1]);
    for (const v of [1, 2]) {
      assert.equal(boneIndices[4 * v], palette.indexOf("hips"));
      assert.deepEqual(weights.slice(4 * v, 4 * v + 4), [1, 0, 0, 0]);
    }
  };
  for (const row of empty) check(rowsOf(palette, [[["spine", 1]], row, row]), 1);
  check(undefined, 0);
});

test("a weight left on a joint outside the palette is refused", (): void => {
  const palette: AutoMovieSkinJoint[] = ["hips", "leftUpperArm"];
  for (const slot of [2, 1]) {
    function pack(): void {
      packHumanBodySkinWeights({
        coincident: Int32Array.of(0),
        palette,
        paletteIndex: indexOf(palette),
        weights: [0.5, 0.5, 0, 0],
        boneIndices: [0, slot, 0, 0],
      });
    }
    if (slot === 1) pack();
    else assert.throws(pack, /outside the palette/);
  }
});
