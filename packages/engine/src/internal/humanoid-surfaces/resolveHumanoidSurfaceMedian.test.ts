import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { resolveHumanoidSurfaceMedian } from "./resolveHumanoidSurfaceMedian";

describe("resolveHumanoidSurfaceMedian", (): void => {
  test("reads unsided regions as median", (): void => {
    assert.equal(resolveHumanoidSurfaceMedian("sternum"), true);
    assert.equal(resolveHumanoidSurfaceMedian("crown"), true);
  });

  test("excludes sided regions and the off-centre liver and spleen", (): void => {
    assert.equal(resolveHumanoidSurfaceMedian("heelLeft"), false);
    assert.equal(resolveHumanoidSurfaceMedian("heelRight"), false);
    assert.equal(resolveHumanoidSurfaceMedian("liver"), false);
    assert.equal(resolveHumanoidSurfaceMedian("spleen"), false);
  });
});
