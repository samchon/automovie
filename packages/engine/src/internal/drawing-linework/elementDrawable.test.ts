import type { IAutoMovieBuiltElement, IAutoMovieDrawingDesignIndex, IAutoMovieDrawingTriangle, IAutoMovieModel } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { elementDrawable } from "./elementDrawable";

const SHIFT: number[] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 2, 1];
const ELEMENT = { id: "lamp", kind: "fixture", space: "hall", model: "m" } as IAutoMovieBuiltElement;
const MODEL = { id: "m", parts: [{ id: "p" }] } as unknown as IAutoMovieModel;
const DESIGN = {
  elements: [ELEMENT],
  matrices: [SHIFT],
  partTriangles: (): IAutoMovieDrawingTriangle[] => [{ a: { x: 0, y: 0, z: 0 }, b: { x: 1, y: 0, z: 0 }, c: { x: 0, y: 1, z: 0 } }],
} as unknown as IAutoMovieDrawingDesignIndex;

void test("places the element's model in the world under its own kind and space", (): void => {
  assert.deepEqual(elementDrawable(DESIGN, ELEMENT, MODEL), {
    id: "lamp",
    kind: "fixture",
    space: "hall",
    triangles: [{ a: { x: 0, y: 0, z: 2 }, b: { x: 1, y: 0, z: 2 }, c: { x: 0, y: 1, z: 2 } }],
  });
});
