import type { IAutoMovieDrawingFrame, IAutoMovieDrawingTriangle, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { drawingSilhouetteEdges } from "./drawingSilhouetteEdges";

const FRAME = { origin: { x: 0, y: 0, z: 0 }, right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 }, normal: { x: 0, y: 0, z: 1 } } as IAutoMovieDrawingFrame;
const v = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });

void test("outlines a lone triangle by all three edges", (): void => {
  assert.equal(drawingSilhouetteEdges(FRAME, [{ a: v(0, 0, 0), b: v(1, 0, 0), c: v(0, 1, 0) }]).length, 3);
});

void test("hides the edge two like-facing triangles share", (): void => {
  const triangles: IAutoMovieDrawingTriangle[] = [
    { a: v(0, 0, 0), b: v(1, 0, 0), c: v(0, 1, 0) },
    { a: v(1, 0, 0), b: v(1, 1, 0), c: v(0, 1, 0) },
  ];
  assert.equal(drawingSilhouetteEdges(FRAME, triangles).length, 4);
});

void test("draws the fold between a front- and a back-facing triangle", (): void => {
  const triangles: IAutoMovieDrawingTriangle[] = [
    { a: v(0, 0, 0), b: v(1, 0, 0), c: v(0, 1, 0) },
    { a: v(1, 0, 0), b: v(0, 1, 0), c: v(1, 1, -1) },
  ];
  assert.equal(drawingSilhouetteEdges(FRAME, triangles).length, 5);
});

void test("skips a degenerate triangle", (): void => {
  assert.deepEqual(drawingSilhouetteEdges(FRAME, [{ a: v(0, 0, 0), b: v(1, 0, 0), c: v(2, 0, 0) }]), []);
});
