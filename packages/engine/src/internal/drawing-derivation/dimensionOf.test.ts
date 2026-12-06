import type { IAutoMovieBuiltEnvironment, IAutoMovieDrawingDesignIndex, IAutoMovieDrawingDimensionSpec, IAutoMovieDrawingFeature, IAutoMovieDrawingFrame, IAutoMovieDrawingTriangle } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { dimensionOf } from "./dimensionOf";

const IDENTITY: number[] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const ENVIRONMENT = { id: "env" } as IAutoMovieBuiltEnvironment;
// Vertices sort (0, 0, 0), (0, 1, 0), (1, 0, 0).
const DESIGN = {
  elements: [{ id: "box", model: "m" }],
  matrices: [IDENTITY],
  models: [{ id: "m", parts: [{ id: "p" }] }],
  partTriangles: (): IAutoMovieDrawingTriangle[] => [{ a: { x: 0, y: 0, z: 0 }, b: { x: 1, y: 0, z: 0 }, c: { x: 0, y: 1, z: 0 } }],
} as unknown as IAutoMovieDrawingDesignIndex;
// The page reads world x and z, so the world y rise is foreshortened away.
const FRAME = {
  origin: { x: 0, y: 0, z: 0 },
  right: { x: 1, y: 0, z: 0 },
  up: { x: 0, y: 0, z: 1 },
  normal: { x: 0, y: -1, z: 0 },
} as IAutoMovieDrawingFrame;
const vertex = (index: number, element: string = "box"): IAutoMovieDrawingFeature => ({ element, part: null, kind: "vertex", index, count: null });
const spec = (measure: "page" | "world", to: IAutoMovieDrawingFeature = vertex(1)): IAutoMovieDrawingDimensionSpec => ({ id: "d", from: vertex(0), to, measure });

void test("measures the world distance between the resolved features", (): void => {
  assert.deepEqual(dimensionOf(ENVIRONMENT, DESIGN, FRAME, spec("world")), {
    id: "d",
    measure: "world",
    status: "resolved",
    from: { x: 0, y: 0 },
    to: { x: 0, y: 0 },
    value: 1,
    reason: null,
  });
});

void test("measures the page distance between the rounded page points", (): void => {
  assert.equal(dimensionOf(ENVIRONMENT, DESIGN, FRAME, spec("page")).value, 0);
  assert.equal(dimensionOf(ENVIRONMENT, DESIGN, FRAME, spec("page", vertex(2))).value, 1);
});

void test("reports the first stale endpoint's reason with null endpoints", (): void => {
  assert.deepEqual(dimensionOf(ENVIRONMENT, DESIGN, FRAME, spec("world", vertex(0, "gone"))), {
    id: "d",
    measure: "world",
    status: "stale",
    from: null,
    to: null,
    value: null,
    reason: 'built environment "env" has no element "gone"',
  });
});
