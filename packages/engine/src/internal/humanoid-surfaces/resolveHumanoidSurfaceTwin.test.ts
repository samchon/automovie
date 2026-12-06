import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { resolveHumanoidSurfaceTwin } from "./resolveHumanoidSurfaceTwin";

describe("resolveHumanoidSurfaceTwin", (): void => {
  test("names the right twin of a left region and the liver for the spleen", (): void => {
    assert.equal(resolveHumanoidSurfaceTwin("palmLeft"), "palmRight");
    assert.equal(resolveHumanoidSurfaceTwin("pocketFrontLeft"), "pocketFrontRight");
    assert.equal(resolveHumanoidSurfaceTwin("spleen"), "liver");
  });

  test("gives a right, a median or the liver region no twin to derive from", (): void => {
    assert.equal(resolveHumanoidSurfaceTwin("palmRight"), undefined);
    assert.equal(resolveHumanoidSurfaceTwin("sternum"), undefined);
    assert.equal(resolveHumanoidSurfaceTwin("liver"), undefined);
  });
});
