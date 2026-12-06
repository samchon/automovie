import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { resolveHumanHeadTargetRegion } from "./resolveHumanHeadTargetRegion";

describe("resolveHumanHeadTargetRegion", () => {
  test("names the back of the head by its region and keeps every other point's name", () => {
    assert.equal(resolveHumanHeadTargetRegion("back"), "headBack");
    assert.equal(resolveHumanHeadTargetRegion("forehead"), "forehead");
  });
});
