import type { IAutoMovieBoundaryFace, IAutoMovieDrawingTriangle, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { boundaryShellTriangles } from "./boundaryShellTriangles";

// The divergence theorem: a closed, outward shell's signed tetrahedra sum to its volume.
const volume = (triangles: readonly IAutoMovieDrawingTriangle[]): number =>
  triangles.reduce((sum: number, { a, b, c }: IAutoMovieDrawingTriangle): number => {
    const cross: IAutoMovieVector3 = { x: b.y * c.z - b.z * c.y, y: b.z * c.x - b.x * c.z, z: b.x * c.y - b.y * c.x };
    return sum + (a.x * cross.x + a.y * cross.y + a.z * cross.z) / 6;
  }, 0);
const face = (outline: IAutoMovieBoundaryFace["outline"]): IAutoMovieBoundaryFace => ({
  origin: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  outline,
  thickness: 0.5,
});
const SQUARE = [
  { x: 0, y: 0 },
  { x: 2, y: 0 },
  { x: 2, y: 1 },
  { x: 0, y: 1 },
];

void test("closes the face's slab with two side and four cap triangles, wound outward", (): void => {
  const triangles: IAutoMovieDrawingTriangle[] = boundaryShellTriangles(face(SQUARE));
  assert.equal(triangles.length, 12);
  assert.ok(Math.abs(volume(triangles) - 1) < 1e-12);
});

void test("winds a clockwise outline outward too", (): void => {
  assert.ok(Math.abs(volume(boundaryShellTriangles(face([...SQUARE].reverse()))) - 1) < 1e-12);
});

void test("puts the far cap at the face's thickness", (): void => {
  const depths: Set<number> = new Set(
    boundaryShellTriangles(face(SQUARE)).flatMap((t: IAutoMovieDrawingTriangle): number[] => [t.a.z, t.b.z, t.c.z]),
  );
  assert.deepEqual([...depths].sort(), [0, 0.5]);
});
