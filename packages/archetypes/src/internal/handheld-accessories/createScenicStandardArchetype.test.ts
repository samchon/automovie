import { assertArchetypeSurface } from "../../../../../tooling/test-runner/src/support/archetypes/assertArchetypeSurface";
import { describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createScenicStandardArchetype } from "./createScenicStandardArchetype";

describe("createScenicStandardArchetype", (): void => {
  test("lays every kind's upright face on the standard's outer face", (): void => {
    for (const kind of ["banner", "roundel"] satisfies ("banner" | "roundel")[])
      for (const seed of [1, 2, 3])
        assertArchetypeSurface(
          createScenicStandardArchetype({ kind }, seed),
          "face",
          "upright",
        );
  });
});
