import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePreparedConstructionProfile } from "@automovie/interface";


import { createConstructionProfileGrid } from "./createConstructionProfileGrid";

describe("createConstructionProfileGrid", () => {
  const prepared = { definition: { loops: [] } } as unknown as IAutoMoviePreparedConstructionProfile.IPrepared;

  test("refuses a chord tolerance that is not positive", () => {
    assert.throws(() => createConstructionProfileGrid(prepared, 0), /positive millimetre chord tolerance/);
    assert.throws(() => createConstructionProfileGrid(prepared, -1), /positive millimetre chord tolerance/);
  });

  test("reads no grid for a profile without loops", () => {
    assert.deepEqual(createConstructionProfileGrid(prepared, 0.1), []);
  });
});
