import type { IAutoMoviePhysicalProfile } from "@automovie/interface";

import { PhysicalModelFixtures } from "../../../../../tooling/test-runner/src/support/engine/PhysicalModelFixtures";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { indexPhysicalSupportSegments } from "./indexPhysicalSupportSegments";

describe("indexPhysicalSupportSegments", () => {
  const profile: IAutoMoviePhysicalProfile = PhysicalModelFixtures.quadrupod();

  test("indexes each bone's segment slot", () => {
    const indices = indexPhysicalSupportSegments(profile);
    profile.segments.forEach(({ bone }, index): void =>
      assert.equal(indices[bone], index),
    );
  });

  test("keeps a repeated bone's first slot", () => {
    const repeated: IAutoMoviePhysicalProfile = {
      ...profile,
      segments: [...profile.segments, { ...profile.segments[0]! }],
    };
    assert.equal(indexPhysicalSupportSegments(repeated)[profile.segments[0]!.bone], 0);
  });

  test("leaves an unknown bone undefined", () => {
    assert.equal(indexPhysicalSupportSegments(profile)["toString"], undefined);
  });
});
