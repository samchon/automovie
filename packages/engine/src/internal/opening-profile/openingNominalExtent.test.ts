import type { IAutoMovieBuiltOpening, IAutoMovieDrawingDesignIndex, IAutoMovieDrawingTriangle } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { openingNominalExtent } from "./openingNominalExtent";

const IDENTITY: number[] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const PANEL: IAutoMovieDrawingTriangle = { a: { x: 0, y: 0, z: 0 }, b: { x: 0.9, y: 0, z: 0 }, c: { x: 0, y: 2.1, z: 0 } };
const DESIGN = {
  elements: [{ id: "door", model: "leaf" }],
  matrices: [IDENTITY],
  models: [{ id: "leaf", parts: [{}] }],
  partTriangles: (): IAutoMovieDrawingTriangle[] => [PANEL],
} as unknown as IAutoMovieDrawingDesignIndex;

void test("reads the opening's fill element by its id", (): void => {
  assert.deepEqual(openingNominalExtent(DESIGN, { fill: "door" } as IAutoMovieBuiltOpening), { basis: "fill", width: 0.9, height: 2.1 });
});

void test("returns null for an unfilled opening without a profile", (): void => {
  assert.equal(openingNominalExtent(DESIGN, { fill: null } as IAutoMovieBuiltOpening), null);
  assert.equal(openingNominalExtent(DESIGN, { fill: "missing" } as IAutoMovieBuiltOpening), null);
});
