import { describe, test } from "vitest";
import { assertArchetypeSurface } from "../test/archetypes/assertArchetypeSurface";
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
