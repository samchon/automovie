import { assertArchetypeSurface } from "../../../../../tooling/test-runner/src/support/archetypes/assertArchetypeSurface";
import { describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createWatchArchetype } from "./createWatchArchetype";

describe("createWatchArchetype", (): void => {
  test("lays the dial flat on the case, its top toward model -Z", (): void => {
    for (const seed of [1, 2, 3])
      assertArchetypeSurface(createWatchArchetype({}, seed), "face", {
        x: 0,
        y: 0,
        z: -1,
      });
  });
});
