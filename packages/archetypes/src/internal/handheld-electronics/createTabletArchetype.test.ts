import { describe, test } from "vitest";
import { assertArchetypeSurface } from "../test/archetypes/assertArchetypeSurface";
import { createTabletArchetype } from "./createTabletArchetype";

describe("createTabletArchetype", (): void => {
  test("lays each model's upright screen on the slab's outer face", (): void => {
    for (const model of ["wifi", "cellular"] satisfies ("wifi" | "cellular")[])
      for (const seed of [1, 2, 3])
        assertArchetypeSurface(
          createTabletArchetype({ model }, seed),
          "screen",
          "upright",
        );
  });
});
