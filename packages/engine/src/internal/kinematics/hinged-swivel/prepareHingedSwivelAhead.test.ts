import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IHingedSwivelScore } from "./IHingedSwivelScore";
import { prepareHingedSwivelAhead } from "./prepareHingedSwivelAhead";

function score(overshoot: number, deviation: number, extra: Partial<IHingedSwivelScore> = {}): IHingedSwivelScore {
  return { overshoot, deviation, ...extra };
}

describe("prepareHingedSwivelAhead", () => {
  const ahead = prepareHingedSwivelAhead();

  test("prefers the smaller overshoot, then the smaller deviation", () => {
    assert.equal(ahead(score(0, 9), score(1, 0)), true);
    assert.equal(ahead(score(1, 0), score(0, 9)), false);
    assert.equal(ahead(score(2, 1), score(2, 3)), true);
    assert.equal(ahead(score(2, 3), score(2, 1)), false);
  });

  test("levels positive overshoots within the rounding and compares deviations", () => {
    assert.equal(ahead(score(1, 3), score(1 + 5e-10, 1)), false);
    assert.equal(ahead(score(1 + 5e-10, 1), score(1, 3)), true);
    assert.equal(ahead(score(1, 1), score(1 + 1e-6, 3)), true);
  });

  test("ranks a legal score by its positive test ahead of an illegal one", () => {
    const legal = score(5, 9, { positive: () => false });
    const illegal = score(0, 0, { positive: () => true });
    assert.equal(ahead(legal, illegal), true);
    assert.equal(ahead(illegal, legal), false);
    assert.equal(ahead(score(5, 1, { positive: () => false }), score(0, 2, { positive: () => false })), true);
  });

  test("refuses a score whose overshoot floor reaches the other's overshoot unless it wins the tie", () => {
    assert.equal(ahead(score(0, 5, { floor: 2 }), score(1, 1)), false);
    assert.equal(ahead(score(0, 1, { floor: 2 }), score(1, 5)), true);
  });
});
