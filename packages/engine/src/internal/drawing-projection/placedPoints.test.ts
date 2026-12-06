import type { IAutoMovieDrawing } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { placedPoints } from "./placedPoints";

void test("yields line ends, polygons, then resolved dimension and annotation points", (): void => {
  const p = (x: number) => ({ x, y: 0 });
  const drawing = {
    lines: [{ from: p(1), to: p(2) }],
    regions: [{ polygon: [p(3), p(4)] }],
    openings: [{ polygon: [p(5)] }],
    dimensions: [
      { status: "resolved", from: p(6), to: p(7) },
      { status: "unresolved", from: null, to: null },
    ],
    annotations: [
      { status: "resolved", at: p(8) },
      { status: "unresolved", at: null },
    ],
  } as unknown as Pick<IAutoMovieDrawing, "lines" | "regions" | "openings" | "dimensions" | "annotations">;
  assert.deepEqual([...placedPoints(drawing)].map((point) => point.x), [1, 2, 3, 4, 5, 6, 7, 8]);
});
