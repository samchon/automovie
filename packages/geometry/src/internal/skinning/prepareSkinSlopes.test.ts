import type { IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ISkinSlopeLayout } from "./ISkinSlopeLayout";
import { prepareSkinSlopes } from "./prepareSkinSlopes";

/** Columns 0.25 m apart in X, whose weight goes from one joint to another from 0.25 to 0.75. */
function sheet(): IAutoMovieMesh {
  const columns: number = 6;
  const positions: number[] = [];
  const boneIndices: number[] = [];
  const weights: number[] = [];
  const indices: number[] = [];
  for (let y: number = 0; y < 3; ++y)
    for (let x: number = 0; x < columns; ++x) {
      positions.push(x / 4, y / 4, 0);
      boneIndices.push(0, 1, 0, 0);
      const share: number = Math.min(1, Math.max(0, (x - 1) / 2));
      weights.push(1 - share, share, 0, 0);
      if (x === 0 || y === 0) continue;
      const at: number = y * columns + x;
      indices.push(at - columns - 1, at - columns, at, at - columns - 1, at, at - 1);
    }
  return {
    positions,
    indices,
    normals: positions.map((_: number, i: number): number => (i % 3 === 2 ? 1 : 0)),
    uvs: null,
    skin: { joints: ["a", "b"], boneIndices, weights },
  };
}

/** The slope of each joint at a source vertex. */
function read(
  { ranges }: ISkinSlopeLayout,
  values: Float32Array,
  vertex: number,
): Map<number, number[]> {
  return new Map(
    Array.from({ length: ranges[2 * vertex + 1]! }, (_: unknown, k: number): [number, number[]] => {
      const at: number = 4 * (ranges[2 * vertex]! + k);
      return [values[at + 3]!, [values[at]!, values[at + 1]!, values[at + 2]!]];
    }),
  );
}

function create(layout: ISkinSlopeLayout, positions: ArrayLike<number>): Float32Array {
  const values: Float32Array = new Float32Array(4 * layout.joints.length);
  layout.write(positions, values);
  return values;
}

describe("prepareSkinSlopes", (): void => {
  test("gives the slope of each weight along the surface, in 1/m", (): void => {
    const mesh: IAutoMovieMesh = sheet();
    const layout: ISkinSlopeLayout = prepareSkinSlopes(mesh)!;
    const slopes: Float32Array = create(layout, mesh.positions);
    // The weight of the second joint rises by one over half a metre.
    const middle: Map<number, number[]> = read(layout, slopes, 6 + 2);
    assert.deepEqual([...middle.keys()].sort(), [0, 1]);
    middle.get(1)!.forEach((x, k): void =>
      assert.ok(Math.abs(x - [2, 0, 0][k]!) < 1e-6));
    middle.get(0)!.forEach((x, k): void =>
      assert.ok(Math.abs(x + [2, 0, 0][k]!) < 1e-6));
    // Where all faces lie in one set of weights nothing is read.
    assert.equal(read(layout, slopes, 6).size, 0);
    assert.equal(read(layout, slopes, 6 + 5).size, 0);
    // At the end of the change half the faces have it.
    assert.ok(Math.abs(read(layout, slopes, 6 + 1).get(1)![0]! - 1) < 1e-6);

    layout.write(Array.from(mesh.positions, (x: number): number => 2 * x), slopes);
    assert.ok(Math.abs(read(layout, slopes, 6 + 2).get(1)![0]! - 1) < 1e-6);
  });

  test("the copies of a texture seam read one slope", (): void => {
    const mesh: IAutoMovieMesh = sheet();
    const whole: ISkinSlopeLayout = prepareSkinSlopes(mesh)!;
    // The second triangle of each cell gets a copy of the middle vertex.
    const middle: number = 6 + 2;
    const copy: number = mesh.positions.length / 3;
    const indices: number[] = Array.from(mesh.indices!, (v: number, i: number): number =>
      v === middle && Math.floor(i / 3) % 2 === 1 ? copy : v);
    const split: IAutoMovieMesh = {
      ...mesh,
      indices,
      positions: [...mesh.positions, 0.5, 0.25, 0],
      normals: [...mesh.normals!, 0, 0, 1],
      skin: {
        ...mesh.skin!,
        boneIndices: [...mesh.skin!.boneIndices, 0, 1, 0, 0],
        weights: [...mesh.skin!.weights, 0.5, 0.5, 0, 0],
      },
    };
    const layout: ISkinSlopeLayout = prepareSkinSlopes(split)!;
    const slopes: Float32Array = create(layout, split.positions);
    const expected: Map<number, number[]> = read(whole, create(whole, mesh.positions), middle);
    for (const vertex of [middle, copy]) {
      const own: Map<number, number[]> = read(layout, slopes, vertex);
      assert.equal(own.size, expected.size);
      for (const [joint, slope] of expected)
        slope.forEach((x, k): void =>
          assert.ok(Math.abs(own.get(joint)![k]! - x) < 1e-6, `vertex ${vertex}`));
    }
  });

  test("a skin of one set of weights has none", (): void => {
    const mesh: IAutoMovieMesh = sheet();
    const weights: number[] = Array.from(mesh.skin!.weights, (_: number, i: number): number => (i % 4 < 2 ? 0.5 : 0));
    assert.equal(prepareSkinSlopes({ ...mesh, skin: { ...mesh.skin!, weights } }), undefined);
    assert.equal(prepareSkinSlopes({ ...mesh, skin: null }), undefined);
  });
});
