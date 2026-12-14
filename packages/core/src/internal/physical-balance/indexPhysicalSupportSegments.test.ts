import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePhysicalProfile } from "@automovie/interface";

import { PhysicalModelFixtures } from "../test/engine/PhysicalModelFixtures";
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
