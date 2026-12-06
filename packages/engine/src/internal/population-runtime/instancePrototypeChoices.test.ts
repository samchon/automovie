import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { instancePrototypeChoices } from "./instancePrototypeChoices";

describe("instancePrototypeChoices", () => {
  test("returns the declared prototypes as given", () => {
    const prototypes = [
      { id: "oak", model: "tree/oak", weight: 2 },
      { id: "elm", model: "tree/elm", weight: 1 },
    ];
    assert.equal(instancePrototypeChoices({ model: "tree", prototypes }), prototypes);
  });

  test("offers the set's own model as one default choice", () => {
    assert.deepEqual(instancePrototypeChoices({ model: "tree" }), [{ id: "default", model: "tree", weight: 1 }]);
  });
});
