import type { IAutoMovieBuiltElement, IAutoMovieDrawingDesignIndex, IAutoMovieDrawingTriangle, IAutoMovieModel, IAutoMovieModelPart } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { drawingElementTriangles } from "./drawingElementTriangles";

const IDENTITY: number[] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const SHIFT: number[] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 5, 0, 0, 1];
const at = (x: number): IAutoMovieDrawingTriangle => ({ a: { x, y: 0, z: 0 }, b: { x, y: 1, z: 0 }, c: { x, y: 0, z: 1 } });
const PARTS = [{ id: "a" }, { id: "b" }] as IAutoMovieModelPart[];
const MODEL = { id: "m", parts: PARTS } as unknown as IAutoMovieModel;
const design = {
  elements: [{ id: "first" }, { id: "second" }],
  matrices: [IDENTITY, SHIFT],
  partTriangles: (_: IAutoMovieModel, part: IAutoMovieModelPart): IAutoMovieDrawingTriangle[] => [at(part.id === "a" ? 0 : 1)],
} as unknown as IAutoMovieDrawingDesignIndex;

void test("places every part's triangles by the element's matrix", (): void => {
  assert.deepEqual(drawingElementTriangles(design, { id: "second" } as IAutoMovieBuiltElement, MODEL), [at(5), at(6)]);
  assert.deepEqual(drawingElementTriangles(design, { id: "first" } as IAutoMovieBuiltElement, MODEL), [at(0), at(1)]);
});

void test("reads only the given parts", (): void => {
  assert.deepEqual(drawingElementTriangles(design, { id: "second" } as IAutoMovieBuiltElement, MODEL, [PARTS[1]!]), [at(6)]);
});
