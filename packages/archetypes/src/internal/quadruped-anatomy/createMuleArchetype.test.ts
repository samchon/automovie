import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { MULE_RECIPE_ARCHETYPE } from "./MULE_RECIPE_ARCHETYPE";
import { createMuleArchetype } from "./createMuleArchetype";

describe("createMuleArchetype", (): void => {
  test("draws a mule and builds the same one from the same seed", (): void => {
    const mule = createMuleArchetype({ tack: "bare" }, 13);
    assert.equal(mule.archetype, MULE_RECIPE_ARCHETYPE);
    assert.equal(JSON.stringify(createMuleArchetype({ tack: "bare" }, 13)), JSON.stringify(mule));
  });

  test("builds each sex on its own figures", (): void => {
    const female = createMuleArchetype({ tack: "bare", sex: "female" }, 13);
    const male = createMuleArchetype({ tack: "bare", sex: "male" }, 13);
    assert.notEqual(JSON.stringify(male), JSON.stringify(female));
  });
});
