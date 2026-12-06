import type { IAutoMovieBuiltOpening, IAutoMovieDrawingDesignIndex, IAutoMovieDrawingFrame, IAutoMovieDrawingTriangle } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { drawingOpeningMark } from "./drawingOpeningMark";

const IDENTITY: number[] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const FRAME = { origin: { x: 0, y: 0, z: 0 }, right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 } } as IAutoMovieDrawingFrame;
const DESIGN = {
  boundaries: [{ id: "wall", face: { origin: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, outline: [], thickness: 0.2 } }],
  elements: [{ id: "door", model: "leaf" }],
  matrices: [IDENTITY],
  models: [{ id: "leaf", parts: [{}] }],
  partTriangles: (): IAutoMovieDrawingTriangle[] => [{ a: { x: 0, y: 0, z: 0 }, b: { x: 0.9, y: 0, z: 0 }, c: { x: 0, y: 2.1, z: 0 } }],
} as unknown as IAutoMovieDrawingDesignIndex;
const opening = (fields: object): IAutoMovieBuiltOpening =>
  ({ id: "o", boundary: "wall", kind: "door", fill: null, ...fields }) as unknown as IAutoMovieBuiltOpening;

void test("projects an authored profile's outline from the boundary face", (): void => {
  const profile = {
    outline: [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 2 },
      { x: 0, y: 2 },
    ],
  };
  assert.deepEqual(drawingOpeningMark(DESIGN, FRAME, opening({ profile })), {
    opening: "o",
    boundary: "wall",
    kind: "door",
    fill: null,
    basis: "profile",
    polygon: [
      { x: 1, y: 0 },
      { x: 2, y: 0 },
      { x: 2, y: 2 },
      { x: 1, y: 2 },
    ],
    width: 1,
    height: 2,
  });
});

void test("marks a fill-measured opening without a polygon", (): void => {
  assert.deepEqual(drawingOpeningMark(DESIGN, FRAME, opening({ fill: "door" })), {
    opening: "o",
    boundary: "wall",
    kind: "door",
    fill: "door",
    basis: "fill",
    polygon: [],
    width: 0.9,
    height: 2.1,
  });
});

void test("marks an opening with neither profile nor fill as unmeasured", (): void => {
  assert.deepEqual(drawingOpeningMark(DESIGN, FRAME, opening({})), {
    opening: "o",
    boundary: "wall",
    kind: "door",
    fill: null,
    basis: "none",
    polygon: [],
    width: null,
    height: null,
  });
});
