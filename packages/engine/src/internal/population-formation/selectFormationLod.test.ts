import type { IAutoMovieCompiledFormationLod } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { selectFormationLod } from "./selectFormationLod";

function tier(
  name: IAutoMovieCompiledFormationLod["tier"],
  maxDistance: number | null,
): IAutoMovieCompiledFormationLod {
  return { tier: name, maxDistance, model: name, modelDigest: name, runtimeModel: name };
}

describe("selectFormationLod", () => {
  const lod = [tier("hero", 10), tier("near", 50), tier("far", null)];

  test("picks the first tier whose range holds the distance at 24 pixels", () => {
    const pick = (distance: number) =>
      selectFormationLod({ lod, distance, projectedPixels: 24, previous: null });
    assert.equal(pick(10).lod.tier, "hero");
    assert.equal(pick(10.5).lod.tier, "near");
    assert.equal(pick(1e6).lod.tier, "far");
  });

  test("shortens the effective distance for a larger projection", () => {
    // 48 pixels look like half the distance at the 24-pixel reference.
    const picked = selectFormationLod({ lod, distance: 16, projectedPixels: 48, previous: null });
    assert.equal(picked.effectiveDistance, 8);
    assert.equal(picked.lod.tier, "hero");
    // A projection under one pixel counts as one pixel.
    assert.equal(
      selectFormationLod({ lod, distance: 1, projectedPixels: 0, previous: null }).effectiveDistance,
      24,
    );
  });

  test("keeps the previous tier within the hysteresis band of its boundary", () => {
    // 10.8 is past the hero range but within 10% of its 10 m boundary.
    const stay = selectFormationLod({ lod, distance: 10.8, projectedPixels: 24, previous: "hero" });
    assert.equal(stay.lod.tier, "hero");
    const leave = selectFormationLod({ lod, distance: 11.5, projectedPixels: 24, previous: "hero" });
    assert.equal(leave.lod.tier, "near");
    // Returning toward the camera, near holds until 10% inside hero's boundary.
    const hold = selectFormationLod({ lod, distance: 9.5, projectedPixels: 24, previous: "near" });
    assert.equal(hold.lod.tier, "near");
    const enter = selectFormationLod({ lod, distance: 8.5, projectedPixels: 24, previous: "near" });
    assert.equal(enter.lod.tier, "hero");
    const tight = selectFormationLod({ lod, distance: 10.8, projectedPixels: 24, previous: "hero", hysteresis: 0 });
    assert.equal(tight.lod.tier, "near");
  });

  test("refuses a formation with no tiers", () => {
    assert.throws(() => selectFormationLod({ lod: [], distance: 1, projectedPixels: 24, previous: null }));
  });
});
