import type { IAutoMovieDrawingFrame, IAutoMovieDrawingTriangle } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { clipDrawingTriangles } from "./clipDrawingTriangles";

const FRAME = { origin: { x: 0, y: 0, z: 0 }, right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 }, normal: { x: 0, y: 0, z: 1 } } as IAutoMovieDrawingFrame;
const flat = (z: number): IAutoMovieDrawingTriangle => ({ a: { x: 0, y: 0, z }, b: { x: 1, y: 0, z }, c: { x: 0, y: 1, z } });

void test("keeps a triangle behind or on the plane and drops one in front", (): void => {
  assert.deepEqual(clipDrawingTriangles(FRAME, [flat(-1), flat(0), flat(1)]), [flat(-1), flat(0)]);
});

void test("fans the kept part of a straddling triangle", (): void => {
  const a = { x: 0, y: 0, z: -1 };
  const c = { x: 0, y: 2, z: -1 };
  assert.deepEqual(clipDrawingTriangles(FRAME, [{ a, b: { x: 2, y: 0, z: 1 }, c }]), [
    { a, b: { x: 1, y: 0, z: 0 }, c: { x: 1, y: 1, z: 0 } },
    { a, b: { x: 1, y: 1, z: 0 }, c },
  ]);
});
