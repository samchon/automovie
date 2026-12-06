import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createDonkeyArchetype } from "./createDonkeyArchetype";

describe("createDonkeyArchetype", (): void => {
  test("draws a donkey and builds the same one from the same seed", (): void => {
    const donkey = createDonkeyArchetype({ tack: "bare" }, 9);
    assert.equal(donkey.archetype, "donkey");
    assert.equal(JSON.stringify(createDonkeyArchetype({ tack: "bare" }, 9)), JSON.stringify(donkey));
  });

  test("holds a stated withers height", (): void => {
    const donkey = createDonkeyArchetype({ tack: "bare", withersHeight: 1.1 }, 9);
    assert.equal(donkey.dimensions.withersHeight, 1.1);
  });
});
