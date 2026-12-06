import { assertArchetypeSurface } from "../../../../../tooling/test-runner/src/support/archetypes/assertArchetypeSurface";
import { describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createPaperArchetype } from "./createPaperArchetype";

describe("createPaperArchetype", (): void => {
  test("lays a sheet's face flat on the sheet, its top toward model -Z", (): void => {
    for (const seed of [1, 2, 3])
      assertArchetypeSurface(createPaperArchetype({ format: "sheet" }, seed), "face", {
        x: 0,
        y: 0,
        z: -1,
      });
  });
});
