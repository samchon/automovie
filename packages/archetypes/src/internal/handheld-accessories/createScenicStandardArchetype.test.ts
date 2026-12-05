import { assertArchetypeSurface } from "../../../../../test/src/support/archetypes/assertArchetypeSurface";
import { describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieArchetypeScenicStandard } from "../../props/AutoMovieArchetypeScenicStandard";
import { createScenicStandardArchetype } from "./createScenicStandardArchetype";

describe("createScenicStandardArchetype", (): void => {
  test("lays every kind's upright face on the standard's outer face", (): void => {
    for (const kind of AutoMovieArchetypeScenicStandard.KINDS)
      for (const seed of [1, 2, 3])
        assertArchetypeSurface(
          createScenicStandardArchetype({ kind }, seed),
          "face",
          "upright",
        );
  });
});
