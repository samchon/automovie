import { assertArchetypeSurface } from "../../../../../tooling/test-runner/src/support/archetypes/assertArchetypeSurface";
import { describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createClipboardArchetype } from "./createClipboardArchetype";

describe("createClipboardArchetype", (): void => {
  test("lays each model's face flat on the board, its top toward model -Z", (): void => {
    for (const model of ["56055", "604037"] satisfies ("56055" | "604037")[])
      for (const seed of [1, 2, 3])
        assertArchetypeSurface(createClipboardArchetype({ model }, seed), "face", {
          x: 0,
          y: 0,
          z: -1,
        });
  });
});
