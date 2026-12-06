import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import { isPhysicalSupportPoseLookupBodies } from "./isPhysicalSupportPoseLookupBodies";

describe("isPhysicalSupportPoseLookupBodies", () => {
  type Source = Exclude<AutoMovieEnginePhysicalBalanceTypes.PoseSource, AutoMovieEnginePhysicalBalanceTypes.PoseLookup>;

  test("tells a body list from a pose record", () => {
    assert.equal(isPhysicalSupportPoseLookupBodies([] as unknown as Source), true);
    assert.equal(isPhysicalSupportPoseLookupBodies({} as unknown as Source), false);
  });
});
