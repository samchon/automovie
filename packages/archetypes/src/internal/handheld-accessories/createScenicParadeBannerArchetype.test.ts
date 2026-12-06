import { assertArchetypeSurface } from "../../../../../tooling/test-runner/src/support/archetypes/assertArchetypeSurface";
import { describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createScenicParadeBannerArchetype } from "./createScenicParadeBannerArchetype";

describe("createScenicParadeBannerArchetype", (): void => {
  test("lays its upright face on the banner's outer face", (): void => {
    for (const seed of [1, 2, 3])
      assertArchetypeSurface(
        createScenicParadeBannerArchetype({}, seed),
        "face",
        "upright",
      );
  });
});
