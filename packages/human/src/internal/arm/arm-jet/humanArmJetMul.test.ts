import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanArmJetMul } from "./humanArmJetMul";
import { humanArmJetSeed } from "./humanArmJetSeed";

describe("humanArmJetMul", () => {
  test("carries the product rule to the second derivative", () => {
    // x^2 at x = 3: [9, 2x, 2].
    assert.deepEqual(humanArmJetMul(humanArmJetSeed(3), humanArmJetSeed(3)), [9, 6, 2]);
    // (x^2)(x) = x^3 at x = 2: [8, 3x^2, 6x].
    const square = humanArmJetMul(humanArmJetSeed(2), humanArmJetSeed(2));
    assert.deepEqual(humanArmJetMul(square, humanArmJetSeed(2)), [8, 12, 12]);
  });

  test("is commutative", () => {
    assert.deepEqual(humanArmJetMul([2, -1, 4], [5, 3, -2]), humanArmJetMul([5, 3, -2], [2, -1, 4]));
  });
});
