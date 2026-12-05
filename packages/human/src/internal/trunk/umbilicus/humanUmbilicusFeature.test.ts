import type { IAutoMovieHumanTrunkFeature } from "@automovie/interface";

import { assert, test } from "../../../../../../test/src/support/unit";
import { HUMAN_UMBILICAL_PROFILE_DEPTH } from "../umbilical-profile/HUMAN_UMBILICAL_PROFILE_DEPTH";
import { HUMAN_UMBILICAL_PROFILE_RADIUS } from "../umbilical-profile/HUMAN_UMBILICAL_PROFILE_RADIUS";
import { humanTrunkFeatureFrameMidline } from "../trunk-feature-frame/humanTrunkFeatureFrameMidline";
import { humanUmbilicusFeature } from "./humanUmbilicusFeature";

test("Umbilicus is a round pit of its radius", () => {
  const f: IAutoMovieHumanTrunkFeature = humanUmbilicusFeature(
    humanTrunkFeatureFrameMidline(1050, 120, "front"),
  );
  const r: number = HUMAN_UMBILICAL_PROFILE_RADIUS;
  assert.equal(f.height(0, 0), -HUMAN_UMBILICAL_PROFILE_DEPTH);
  for (const angle of [0, 1, 2.5, 4])
    assert.ok(Math.abs(f.height(r * Math.cos(angle), r * Math.sin(angle))) < 1e-12);
  // Equal radii in every direction give equal depths.
  assert.ok(Math.abs(f.height(r / 2, 0) - f.height(0, -r / 2)) < 1e-15);
  assert.deepEqual(f.reach, { u: [-r, r], v: [-r, r] });
});
