import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { sameInputsList } from "./sameInputsList";

describe("sameInputsList", () => {
  const equal = (p: number, q: number): boolean => Object.is(p, q);

  test("matches lists equal item by item, in order", () => {
    assert.equal(sameInputsList([1, 2], [1, 2], equal), true);
    assert.equal(sameInputsList([], [], equal), true);
    assert.equal(sameInputsList([1, 2], [2, 1], equal), false);
  });

  test("tells lists of different lengths apart, a shared prefix included", () => {
    assert.equal(sameInputsList([1], [1, 2], equal), false);
    assert.equal(sameInputsList([1, 2], [1], equal), false);
  });
});
