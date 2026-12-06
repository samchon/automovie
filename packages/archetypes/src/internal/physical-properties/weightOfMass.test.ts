import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { weightOfMass } from "./weightOfMass";

test("weighs a part by its volume times its relative density, one when undeclared", (): void => {
  assert.equal(weightOfMass("leg", 0.5, { leg: 3 }, {}), 1.5);
  assert.equal(weightOfMass("leg", 0.5, {}, {}), 0.5);
});

test("lets an authored share replace the density product, zero included", (): void => {
  assert.equal(weightOfMass("leg", 0.5, { leg: 3 }, { leg: 7 }), 7);
  assert.equal(weightOfMass("leg", 0.5, { leg: -1 }, { leg: 0 }), 0);
});

test("refuses a nonpositive density, a negative share and a product binary64 cannot hold", (): void => {
  for (const [volume, density, shares] of [
    [0.5, { leg: 0 }, {}],
    [0.5, {}, { leg: -1 }],
    [2 ** 600, { leg: 2 ** 600 }, {}],
    [1.5, { leg: Number.MIN_VALUE }, {}],
  ] satisfies [number, Record<string, number>, Record<string, number>][])
    assert.throws(() => weightOfMass("leg", volume, density, shares), Error);
});
