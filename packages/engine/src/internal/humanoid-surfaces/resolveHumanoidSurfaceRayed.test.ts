import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { resolveHumanoidSurfaceRayed } from "./resolveHumanoidSurfaceRayed";

describe("resolveHumanoidSurfaceRayed", () => {
  test("rays a region the surface table stations on a bone", () => {
    for (const region of ["crown", "liver", "groin", "kneeLeft", "footTopRight"] as const)
      assert.equal(resolveHumanoidSurfaceRayed(region), true, region);
  });

  test("does not ray a region placed by a digit, palm or sole surface instead", () => {
    for (const region of ["palmLeft", "indexTipLeft", "thumbPadRight", "soleLeft", "heelRight", "seat"] as const)
      assert.equal(resolveHumanoidSurfaceRayed(region), false, region);
  });
});
