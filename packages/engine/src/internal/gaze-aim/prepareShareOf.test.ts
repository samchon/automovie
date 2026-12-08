import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareShareOf } from "./prepareShareOf";

describe("prepareShareOf", (): void => {
  test("gives an immobile axis no share", (): void => {
    assert.equal(prepareShareOf(null)(30), 0);
  });

  test("takes the need up to the range's end on its side", (): void => {
    const share = prepareShareOf({ min: -20, max: 40 });
    assert.equal(share(25), 25);
    assert.equal(share(60), 40);
    assert.equal(share(-50), -20);
  });

  test("never flips sign for a range that excludes zero", (): void => {
    const bent = prepareShareOf({ min: 10, max: 40 });
    assert.equal(bent(0), 0);
    assert.equal(bent(-15), 0);
    assert.equal(bent(5), 5);
  });
});
