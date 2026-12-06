import { assertArchetypeSurfaces } from "../../../../../tooling/test-runner/src/support/archetypes/assertArchetypeSurfaces";
import { test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeRock } from "../../nature/AutoMovieArchetypeRock";
import { createRockArchetype } from "./createRockArchetype";

test("makes cobbles and boulders of stone resting at stone's pair on concrete", (): void => {
  // Stone on concrete: 0.57 static, 0.53 kinetic.
  for (const kind of ["cobble", "boulder"] satisfies AutoMovieArchetypeRock.Kind[])
    assertArchetypeSurfaces(createRockArchetype({ kind }, 1), { stone: "stone" }, [0.57, 0.53]);
});
