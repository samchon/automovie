import type { IAutoMovieMeshSweep, IAutoMovieProfilePoint } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { revolveProfile } from "./revolveProfile";
import { sweepForm } from "./sweepForm";

test("the two pyramids meet at one square, pooling seam normals and pole fans", () => {
  const result: ReturnType<typeof revolveProfile> = revolveProfile({
    profile: [{ x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }],
    segments: 4,
  }, { vertices: 7, indices: 24 });
  assert.ok(result.success);
  const { normals, positions, uvs, indices } = result.value;
  assert.equal(indices!.length, 24);
  assert.equal(positions.length, 21);
  assert.ok(Math.abs(normals![1]! + 1) < 1e-14);
  assert.ok(Math.abs(normals![19]! - 1) < 1e-14);
  for (const i of [3, 15])
    assert.ok(Math.abs(normals![i]! - 1) < 1e-14);
  assert.ok(Math.abs(uvs![2]! - uvs![10]! - 2 * Math.PI) < 1e-14);
  assert.ok(Math.abs(uvs![13]! - 2 * Math.SQRT2) < 1e-14);
});

test("off-axis rims stay open and authored reversal turns the normals inward", () => {
  const profile: IAutoMovieProfilePoint[] = [{ x: 2, y: 1 }, { x: 2, y: -1 }];
  const result: ReturnType<typeof revolveProfile> = revolveProfile(
    { profile, segments: 4 }, { vertices: 10, indices: 24 },
  );
  assert.ok(result.success);
  assert.equal(result.value.indices!.length, 24);
  assert.ok(result.value.normals![0]! < 0);
  for (const segments of [2, 3.5, 5, Number.MAX_SAFE_INTEGER])
    assert.ok(!revolveProfile({ profile, segments }, { vertices: 10, indices: 24 }).success);
  for (const x of [0, -1, Number.MAX_VALUE, Number.MIN_VALUE])
    assert.ok(!revolveProfile({ profile: [{ x, y: 0 }, { x, y: 1 }], segments: 4 },
      { vertices: 10, indices: 24 }).success);
});

test("parameter correspondence charges real corners, seams, caps and flat splits", () => {
  const props: IAutoMovieMeshSweep.IProps = {
    sweep: {
      spine: {
        points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 3, z: 0 }],
        normal: { x: 1, y: 0, z: 0 },
      },
      correspondence: "parameter",
      stations: [{ at: 0, section: { type: "polygon", points: [
        { x: -1, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 1 }, { x: -1, y: 1 },
      ] } }],
    },
    shading: "smooth",
  };
  const mesh: ReturnType<typeof sweepForm> = sweepForm(props, { vertices: 18, indices: 36 });
  assert.ok(mesh.success);
  assert.equal(mesh.value.positions.length, 54);
  assert.equal(mesh.value.indices!.length, 36);
  assert.ok(!sweepForm(props, { vertices: 18, indices: 35 }).success);
  assert.ok(!sweepForm({ ...props, shading: "flat" }, { vertices: 31, indices: 36 }).success);
  assert.ok(sweepForm({ ...props, caps: false }, { vertices: 10, indices: 24 }).success);
});
