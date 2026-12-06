import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createCatArchetype } from "./createCatArchetype";

describe("createCatArchetype", (): void => {
  test("names the adult cat and builds the same cat from the same seed", (): void => {
    const cat = createCatArchetype({}, 5);
    assert.equal(cat.archetype, "cat");
    assert.equal(cat.name, "adult domestic cat prototype");
    assert.equal(JSON.stringify(createCatArchetype({}, 5)), JSON.stringify(cat));
  });

  test("carries the stated identifier", (): void => {
    assert.equal(createCatArchetype({ id: "tabby" }, 5).id, "tabby");
  });
});
