import type { IAutoMovieDrawingFrame, IAutoMovieDrawingTriangle } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { drawingCutEdges } from "./drawingCutEdges";

const FRAME = { origin: { x: 0, y: 0, z: 0 }, right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 }, normal: { x: 0, y: 0, z: 1 } } as IAutoMovieDrawingFrame;

void test("cuts a straddling triangle along its two crossing edges", (): void => {
  const triangle: IAutoMovieDrawingTriangle = { a: { x: 0, y: 0, z: -1 }, b: { x: 2, y: 0, z: 1 }, c: { x: 0, y: 2, z: -1 } };
  assert.deepEqual(drawingCutEdges(FRAME, [triangle]), [{ from: { x: 1, y: 0, z: 0 }, to: { x: 1, y: 1, z: 0 } }]);
});

void test("starts a cut at a corner on the plane", (): void => {
  const a = { x: 0, y: 0, z: 0 };
  assert.deepEqual(drawingCutEdges(FRAME, [{ a, b: { x: 2, y: 0, z: 1 }, c: { x: 2, y: 0, z: -1 } }]), [{ from: a, to: { x: 2, y: 0, z: 0 } }]);
});

void test("cuts nothing from a triangle on one side or in the plane", (): void => {
  const flat = (z: number): IAutoMovieDrawingTriangle => ({ a: { x: 0, y: 0, z }, b: { x: 1, y: 0, z }, c: { x: 0, y: 1, z } });
  assert.deepEqual(drawingCutEdges(FRAME, [flat(1), flat(-1), flat(0)]), []);
});
