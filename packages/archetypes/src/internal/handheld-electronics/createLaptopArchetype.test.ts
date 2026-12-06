import { assertArchetypeSurface } from "../../../../../tooling/test-runner/src/support/archetypes/assertArchetypeSurface";
import { describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createLaptopArchetype } from "./createLaptopArchetype";

describe("createLaptopArchetype", (): void => {
  test("lays each model's screen on the lid, reading from hinge to top", (): void => {
    for (const model of ["air13", "air15"] satisfies ("air13" | "air15")[])
      for (const seed of [1, 2, 3])
        assertArchetypeSurface(
          createLaptopArchetype({ model }, seed),
          "screen",
          "upright",
        );
  });
});
