import { nclose } from "@automovie/config";
import { AutoMovieGeometryMeshBuildingOperations } from "@automovie/geometry";
import type { IAutoMovieMesh, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IFaceFrame } from "./IFaceFrame";
import { frameFace } from "./frameFace";

const SITES: Parameters<typeof frameFace>[2] = {
  nose: { x: 0, y: -0.15, z: 1 }, mouth: { x: 0, y: -0.4, z: 1 },
};
const EYES: IFaceFrame["eyes"] = { left: { x: 0.03, y: 0.08, z: 0.08 }, right: { x: -0.03, y: 0.08, z: 0.08 } };

/** A block of 0.2 by 0.2 by twice the depth, whose middle is 0.1 above its link. */
function block(depth: number): IAutoMovieMesh {
  return AutoMovieGeometryMeshBuildingOperations.buildConvexHull(
    [-0.1, 0.1].flatMap((x) => [0, 0.2].flatMap((y) => [-depth, depth].map((z) => ({ x, y, z })))),
  );
}

/** Two meshes as one, in the order of their triangles. */
function join(a: IAutoMovieMesh, b: IAutoMovieMesh): IAutoMovieMesh {
  const count: number = a.positions.length / 3;
  return {
    ...a, normals: null, uvs: null,
    positions: [...a.positions, ...b.positions],
    indices: [...a.indices!, ...Array.from(b.indices!, (index) => index + count)],
  };
}

function near(a: IAutoMovieVector3, b: IAutoMovieVector3, name: string): void {
  assert.ok((["x", "y", "z"] as const).every((axis) => nclose(a[axis], b[axis], 1e-6)), `${name}: ${JSON.stringify(a)}`);
}

describe("frameFace", (): void => {
  test("keeps the eyes where they turn, and has the nose and the mouth where their directions leave the head", (): void => {
    const frame: IFaceFrame = frameFace(block(0.1), EYES, SITES);
    assert.deepEqual([frame.eyes, frame.turning], [EYES, true]);
    near(frame.size, { x: 0.2, y: 0.2, z: 0.2 }, "size");
    // From the middle of the block the front is 0.1 ahead, so a direction falls by a tenth of its slope.
    near(frame.nose, { x: 0, y: 0.1 - 0.015, z: 0.1 }, "nose");
    near(frame.mouth, { x: 0, y: 0.1 - 0.04, z: 0.1 }, "mouth");
  });

  test("takes the outer one of two layers, in either order of their triangles", (): void => {
    const [outer, inner] = [block(0.1), block(0.05)];
    for (const head of [join(outer, inner), join(inner, outer)])
      near(frameFace(head, EYES, SITES).nose, { x: 0, y: 0.085, z: 0.1 }, "nose");
  });

  test("has the usual places where the eyes were not measured or a direction leaves nothing", (): void => {
    const blind: IFaceFrame = frameFace(block(0.1), null, SITES);
    assert.equal(blind.turning, false);
    near(blind.eyes.left, { x: 0.047, y: 0.123, z: 0 }, "left eye");
    near(blind.eyes.right, { x: -0.047, y: 0.123, z: 0 }, "right eye");
    // The back of the block alone, seen from ahead through its open front.
    const back: IAutoMovieMesh = {
      positions: [-0.1, 0, -0.1, 0.1, 0, -0.1, 0.1, 0.2, -0.1, -0.1, 0.2, -0.1, 0, 0.2, 0.1],
      indices: [0, 1, 2, 0, 2, 3], normals: null, uvs: null, skin: null,
    };
    const open: IFaceFrame = frameFace(back, EYES, SITES);
    near(open.nose, { x: 0, y: 0.091, z: 0 }, "nose");
    near(open.mouth, { x: 0, y: 0.053, z: 0 }, "mouth");
  });
});
