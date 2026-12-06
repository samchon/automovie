import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { buildingPointKey } from "./buildingPointKey";

test("joins the planar coordinates with a comma", (): void => {
  assert.equal(buildingPointKey({ x: 1, y: 2.5 }), "1,2.5");
});

test("collapses negative zero to the same key as zero", (): void => {
  assert.equal(buildingPointKey({ x: -0, y: -0 }), buildingPointKey({ x: 0, y: 0 }));
});
