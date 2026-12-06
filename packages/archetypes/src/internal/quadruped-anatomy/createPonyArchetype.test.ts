import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { PONY_RECIPE_ARCHETYPE } from "./PONY_RECIPE_ARCHETYPE";
import { createPonyArchetype } from "./createPonyArchetype";

describe("createPonyArchetype", (): void => {
  test("draws a pony and builds the same one from the same seed", (): void => {
    const pony = createPonyArchetype({ tack: "bare" }, 11);
    assert.equal(pony.archetype, PONY_RECIPE_ARCHETYPE);
    assert.equal(JSON.stringify(createPonyArchetype({ tack: "bare" }, 11)), JSON.stringify(pony));
  });

  test("builds each breed on its own figures", (): void => {
    const shetland = createPonyArchetype({ tack: "bare", breed: "shetland" }, 11);
    const welsh = createPonyArchetype({ tack: "bare", breed: "welshPony" }, 11);
    const short: number | undefined = shetland.dimensions.withersHeight;
    const tall: number | undefined = welsh.dimensions.withersHeight;
    assert.ok(short !== undefined && tall !== undefined && short < tall);
  });
});
