import type { IAutoMovieGeometry, IAutoMovieModelPart } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { sameCaptureGeometry } from "./sameCaptureGeometry";

const box = (width: number): IAutoMovieGeometry =>
  ({ type: "primitive", shape: { type: "box", width, height: 0.2, depth: 0.3 } });

const part = (id: string, geometry: IAutoMovieGeometry): IAutoMovieModelPart =>
  ({ id, name: null, geometry, material: null, attachedBone: null, transform: null });

test("fixed geometry requires the same ordered ids and shapes, and lets the transforms differ", () => {
  const [left, right] = [part("left", box(0.1)), part("right", box(0.2))];
  const moved = {
    translation: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 },
  };
  const rest = [left, right];
  assert.ok(sameCaptureGeometry(rest, [{ ...part("left", box(0.1)), transform: moved }, right]));
  assert.ok(!sameCaptureGeometry(rest, [right]));
  assert.ok(!sameCaptureGeometry(rest, [right, left]));
  assert.ok(!sameCaptureGeometry(rest, [{ ...left, id: "other" }, right]));
  assert.ok(!sameCaptureGeometry(rest, [{ ...left, geometry: right.geometry }, right]));
});

test("one moved vertex makes another geometry, in a list and in a typed buffer", () => {
  const corners = (x: number): number[] => [x, 0, 0, 1, 0, 0, 0, 1, 0];
  const mesh = (positions: number[] | Float32Array): IAutoMovieModelPart[] =>
    [part("face", { type: "mesh", mesh: { positions, normals: null, uvs: null, indices: [0, 1, 2], skin: null } })];
  for (const hold of [(row: number[]) => row, (row: number[]) => Float32Array.from(row)]) {
    assert.ok(sameCaptureGeometry(mesh(hold(corners(0))), mesh(hold(corners(0)))));
    assert.ok(!sameCaptureGeometry(mesh(hold(corners(0))), mesh(hold(corners(0.5)))));
  }
});
