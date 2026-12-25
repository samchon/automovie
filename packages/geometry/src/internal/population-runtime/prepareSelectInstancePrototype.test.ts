import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareSelectInstancePrototype } from "./prepareSelectInstancePrototype";

const seededValue = AutoMovieGeometryMath.seededValue;

const OAK = { id: "oak", model: "tree/oak", weight: 3 };
const ELM = { id: "elm", model: "tree/elm", weight: 1 };

describe("prepareSelectInstancePrototype", () => {
  const select = prepareSelectInstancePrototype({ id: "grove", seed: 7, prototypes: [OAK, ELM] });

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

  test("refuses to draw from weights that give no share, but keeps named choices", () => {
    const bare = { ...ELM, weight: 0 };
    const zero = prepareSelectInstancePrototype({ id: "grove", seed: 7, prototypes: [{ ...OAK, weight: 0 }, bare] });
    assert.throws(() => zero(2, undefined), /"grove" slot 2 draws among 2 prototypes whose weights are all zero/);
    assert.equal(zero(2, "elm"), bare);
    for (const weight of [-1, Infinity]) {
      const broken = prepareSelectInstancePrototype({ id: "grove", seed: 7, prototypes: [OAK, { ...ELM, weight }] });
      assert.throws(() => broken(0, undefined), /prototype "elm" has weight/);
    }
  });

  test("refuses every slot of a population with an empty prototype list", () => {
    const none = prepareSelectInstancePrototype({ id: "grove", seed: 7, prototypes: [] });
    assert.throws(() => none(0, undefined), /Population "grove" has no prototype choices/);
  });
});
