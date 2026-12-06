import type { IAutoMovieBuiltSpace } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { builtSpaceIsConvex } from "./builtSpaceIsConvex";

void test("calls a space convex only when one cell and no shell bound it", (): void => {
  assert.equal(builtSpaceIsConvex({ cells: [{}] } as unknown as IAutoMovieBuiltSpace), true);
  assert.equal(builtSpaceIsConvex({ cells: [{}, {}] } as unknown as IAutoMovieBuiltSpace), false);
  assert.equal(builtSpaceIsConvex({ cells: [{}], shell: {} } as unknown as IAutoMovieBuiltSpace), false);
  assert.equal(builtSpaceIsConvex({ cells: [] } as unknown as IAutoMovieBuiltSpace), false);
});
