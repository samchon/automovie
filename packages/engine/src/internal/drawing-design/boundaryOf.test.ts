import type { IAutoMovieBuiltBoundary, IAutoMovieDrawingDesignIndex } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { boundaryOf } from "./boundaryOf";

void test("finds the indexed boundary with the id, or nothing", (): void => {
  const party = { id: "party-wall" } as IAutoMovieBuiltBoundary;
  const design = { boundaries: [party] } as unknown as IAutoMovieDrawingDesignIndex;
  assert.equal(boundaryOf(design, "party-wall"), party);
  assert.equal(boundaryOf(design, "facade"), undefined);
});
