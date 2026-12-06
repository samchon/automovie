import { seededValue } from "../numeric-seeds/seedMixing/seededValue";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSelectInstancePrototype } from "./prepareSelectInstancePrototype";

const OAK = { id: "oak", model: "tree/oak", weight: 3 };
const ELM = { id: "elm", model: "tree/elm", weight: 1 };

describe("prepareSelectInstancePrototype", () => {
  const select = prepareSelectInstancePrototype({ id: "grove", seed: 7, model: "tree", prototypes: [OAK, ELM] });

  test("returns an explicitly named prototype", () => {
    assert.equal(select(0, "elm"), ELM);
    assert.throws(() => select(4, "ash"), /slot 4 references missing prototype "ash"/);
  });

  test("draws a slot's prototype by weight from its seeded value", () => {
    for (let slot = 0; slot < 64; ++slot) {
      // The oak covers the first three quarters of the unit draw.
      const want = seededValue(7, slot, 0x70726f74) * 4 < 3 ? OAK : ELM;
      assert.equal(select(slot, undefined), want, `slot ${slot}`);
    }
  });

  test("draws the set's own model when it declares no prototypes", () => {
    const own = prepareSelectInstancePrototype({ id: "grove", seed: 7, model: "tree" });
    assert.deepEqual(own(3, undefined), { id: "default", model: "tree", weight: 1 });
    assert.deepEqual(own(3, "default"), { id: "default", model: "tree", weight: 1 });
  });

  test("refuses every slot of a set with an empty prototype list", () => {
    const none = prepareSelectInstancePrototype({ id: "grove", seed: 7, model: "tree", prototypes: [] });
    assert.throws(() => none(0, undefined), /Instance set "grove" has no prototype choices/);
  });
});
