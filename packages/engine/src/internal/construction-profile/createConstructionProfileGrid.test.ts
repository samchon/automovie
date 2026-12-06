import type { IAutoMoviePreparedConstructionProfile } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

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
