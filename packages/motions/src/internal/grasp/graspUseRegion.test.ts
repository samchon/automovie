import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { graspUseRegion } from "./graspUseRegion";

test("names the presented region, none for a place ahead of the body", () => {
  assert.equal(graspUseRegion(undefined), undefined);
  assert.equal(graspUseRegion("ahead"), undefined);
  assert.equal(graspUseRegion({ type: "ahead" } as never), undefined);
  assert.equal(graspUseRegion("mouth"), "mouth");
  assert.equal(graspUseRegion({ type: "mouth" } as never), "mouth");
  assert.equal(graspUseRegion({ type: "region", region: "chest" } as never), "chest");
  // An untagged region predates the tag and reads the same.
  assert.equal(graspUseRegion({ region: "head" } as never), "head");
});
