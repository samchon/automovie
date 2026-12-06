import type { IAutoMovieDrawingFrame, IAutoMovieDrawingLine } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IDrawable } from "./IDrawable";
import { draftEdge } from "./draftEdge";

const FRAME = { origin: { x: 0, y: 0, z: 0 }, right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 }, normal: { x: 0, y: 0, z: 1 } } as IAutoMovieDrawingFrame;
const DRAWABLE: IDrawable = { id: "wall-1", kind: "wall", space: "hall", triangles: [] };

void test("projects, rounds and orients an edge by page x then y", (): void => {
  const lines: IAutoMovieDrawingLine[] = [];
  draftEdge(lines, DRAWABLE, "cut", FRAME, { from: { x: 2, y: 0.0000000001, z: 5 }, to: { x: 0, y: 0, z: 5 } });
  assert.deepEqual(lines, [{ owner: "wall-1", space: "hall", layer: "wall", role: "cut", from: { x: 0, y: 0 }, to: { x: 2, y: 0 } }]);
});

void test("drops an edge that projects to a point", (): void => {
  const lines: IAutoMovieDrawingLine[] = [];
  draftEdge(lines, DRAWABLE, "projected", FRAME, { from: { x: 1, y: 1, z: 0 }, to: { x: 1, y: 1, z: 3 } });
  assert.deepEqual(lines, []);
});
