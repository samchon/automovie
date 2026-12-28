import type { IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { modelDrawingMesh } from "../model-form/modelDrawingMesh";
import { creaseMesh } from "./creaseMesh";

/** Three strips that turn by `degrees` where they meet, with one row of points at each fold. */
function strips(degrees: number): IAutoMovieMesh {
  const positions: number[] = [];
  let x: number = 0;
  let y: number = 0;
  for (let i: number = 0; i < 4; ++i) {
    positions.push(x, y, 0, x, y, 1);
    x += Math.cos(i * degrees * Math.PI / 180);
    y += Math.sin(i * degrees * Math.PI / 180);
  }
  const indices: number[] = [0, 2, 4].flatMap((a) => [a, a + 1, a + 3, a, a + 3, a + 2]);
  return { positions, indices, normals: null, uvs: positions.flatMap((_, i) => i % 3 ? [] : [i, 1]), skin: null };
}

test("a gentle fold keeps one normal and a steep one takes a normal for each side", () => {
  const smooth = creaseMesh(strips(20));
  assert.equal(smooth.positions.length, 3 * 8);
  // The fold between the first strips has the direction halfway between theirs.
  const fold = Array.from({ length: 8 }, (_, i) => i).find((i) => Math.abs(smooth.positions[3 * i]! - 1) <= 1e-12)!;
  assert.ok(Math.abs(Math.abs(smooth.normals![3 * fold]!) - Math.sin(Math.PI / 18)) <= 1e-12);
  const sharp = creaseMesh(strips(45));
  assert.equal(sharp.positions.length, 3 * 12);
  assert.equal(sharp.uvs!.length, 2 * 12);
  assert.deepEqual(sharp.indices!.length, 18);
});

test("a post drawn by a sweep has flat faces and a turned one a round wall under a flat top", () => {
  const post = modelDrawingMesh({ type: "sweep", sweep: {
    correspondence: "parameter",
    spine: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 2, z: 0 }], normal: { x: 0, y: 0, z: 1 } },
    stations: [{ at: 0, section: { type: "polygon", points: [
      { x: -1, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 1 }, { x: -1, y: 1 },
    ] } }],
  } });
  for (let i: number = 0; i < post.normals!.length; i += 3) {
    const normal = [0, 1, 2].map((k) => Math.abs(post.normals![i + k]!));
    assert.ok(Math.abs(Math.max(...normal) - 1) <= 1e-12, `${normal}`);
  }
  const turned = modelDrawingMesh({ type: "revolve", profile: [{ x: 1, y: 0 }, { x: 1, y: 2 }] });
  for (let i: number = 0; i < turned.normals!.length; i += 3) {
    const [x, y, z] = [0, 1, 2].map((k) => turned.normals![i + k]!) as [number, number, number];
    // Each normal is upright or level, and a level one points straight out from the axis.
    assert.ok(Math.abs(Math.abs(y) - 1) <= 1e-9 || Math.abs(y) <= 1e-9);
    if (Math.abs(y) <= 1e-9) assert.ok(x * turned.positions[i]! + z * turned.positions[i + 2]! >= 1 - 1e-9);
  }
});

test("builds vertex stars and normal copies without Array.from per-vertex array allocations", () => {
  const input: IAutoMovieMesh = strips(45);
  const origFrom = Array.from;
  let arrayFromCalls: number = 0;
  Array.from = ((...args: Parameters<typeof Array.from>): unknown[] => {
    ++arrayFromCalls;
    return (origFrom as (...a: unknown[]) => unknown[]).apply(Array, args);
  }) as typeof Array.from;
  let sharp!: IAutoMovieMesh;
  try {
    sharp = creaseMesh(input);
  } finally {
    Array.from = origFrom;
  }
  assert.equal(arrayFromCalls, 0);
  assert.equal(sharp.positions.length, 3 * 12);
  assert.equal(sharp.uvs!.length, 2 * 12);
  assert.equal(sharp.indices!.length, 18);
});
