import type { IAutoMovieHumanTrunkFeature } from "@automovie/interface";

import { assert, test } from "../../../../../../test/src/support/unit";
import { HUMAN_SPINAL_PROFILE_DEPTH } from "../spinal-profile/HUMAN_SPINAL_PROFILE_DEPTH";
import { HUMAN_SPINAL_PROFILE_RADIUS } from "../spinal-profile/HUMAN_SPINAL_PROFILE_RADIUS";
import { humanTrunkFeatureFrameMidline } from "../trunk-feature-frame/humanTrunkFeatureFrameMidline";
import { humanSpinalGrooveFeature } from "./humanSpinalGrooveFeature";

test("Spinal groove feature's reach bounds where its height is not zero", () => {
  const half: number = 180;
  const f: IAutoMovieHumanTrunkFeature = humanSpinalGrooveFeature(
    humanTrunkFeatureFrameMidline(1200, -100, "back"),
    half,
  );
  assert.deepEqual(f.reach.u, [-HUMAN_SPINAL_PROFILE_RADIUS, HUMAN_SPINAL_PROFILE_RADIUS]);
  assert.deepEqual(f.reach.v, [-half, half]);
  assert.equal(f.height(f.reach.u[1], 0) + 0, 0);
  assert.equal(f.height(0, f.reach.v[0]) + 0, 0);
});

test("Spinal groove feature is deepest at its apex", () => {
  const f: IAutoMovieHumanTrunkFeature = humanSpinalGrooveFeature(
    humanTrunkFeatureFrameMidline(1200, -100, "back"),
    180,
  );
  assert.deepEqual(f.apex, [0, 0]);
  assert.equal(f.height(...f.apex), -HUMAN_SPINAL_PROFILE_DEPTH);
  for (const [u, v] of [
    [5, 0],
    [0, 150],
    [-12, 40],
  ] as const)
    assert.ok(f.height(u, v) >= f.height(0, 0));
});
