import { assertArchetypeSurface } from "../../../../../tooling/test-runner/src/support/archetypes/assertArchetypeSurface";
import { describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createCameraArchetype } from "./createCameraArchetype";

describe("createCameraArchetype", (): void => {
  test("lays each model's upright screen on the body's back face", (): void => {
    for (const model of ["grIII", "x100vi"] satisfies ("grIII" | "x100vi")[])
      for (const seed of [1, 2, 3])
        assertArchetypeSurface(
          createCameraArchetype({ model }, seed),
          "screen",
          "upright",
        );
  });
});
