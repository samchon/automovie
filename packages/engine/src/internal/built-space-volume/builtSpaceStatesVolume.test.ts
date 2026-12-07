import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieBuiltSpace } from "@automovie/interface";


import { builtSpaceStatesVolume } from "./builtSpaceStatesVolume";

void test("states a volume with a cell or a shell and none with neither", (): void => {
  assert.equal(builtSpaceStatesVolume({ cells: [{}] } as unknown as IAutoMovieBuiltSpace), true);
  assert.equal(builtSpaceStatesVolume({ cells: [], shell: {} } as unknown as IAutoMovieBuiltSpace), true);
  assert.equal(builtSpaceStatesVolume({ cells: [] } as unknown as IAutoMovieBuiltSpace), false);
});
