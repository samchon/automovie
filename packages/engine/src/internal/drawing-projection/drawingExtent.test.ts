import type { IAutoMovieDrawing } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { drawingExtent } from "./drawingExtent";

type Content = Pick<IAutoMovieDrawing, "lines" | "regions" | "openings" | "dimensions" | "annotations">;
const EMPTY = { lines: [], regions: [], openings: [], dimensions: [], annotations: [] };

void test("spans every placed point", (): void => {
  const drawing = {
    ...EMPTY,
    lines: [{ from: { x: 1, y: 5 }, to: { x: -2, y: 3 } }],
    regions: [{ polygon: [{ x: 4, y: -1 }] }],
  } as unknown as Content;
  assert.deepEqual(drawingExtent(drawing), { min: { x: -2, y: -1 }, max: { x: 4, y: 5 } });
});

void test("returns null for a drawing with no placed point", (): void => {
  assert.equal(drawingExtent(EMPTY as unknown as Content), null);
});
