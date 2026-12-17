import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { assertArchetypeSurface } from "../test/archetypes/assertArchetypeSurface";
import { createPhoneArchetype } from "./createPhoneArchetype";

describe("createPhoneArchetype", (): void => {
  test("lays its upright screen on the slab's outer face", (): void => {
    for (const seed of [1, 2, 3])
      assertArchetypeSurface(
        requireArchetypeFixture(createPhoneArchetype({}, seed)),
        "screen",
        "upright",
      );
  });
});
