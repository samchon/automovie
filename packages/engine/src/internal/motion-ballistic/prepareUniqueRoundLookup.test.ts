import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareUniqueRoundLookup } from "./prepareUniqueRoundLookup";

describe("prepareUniqueRoundLookup", (): void => {
  const ball = { id: "ball" };
  const hoop = { id: "hoop" };

  test("finds a unique id by a scan and by a prepared index alike", (): void => {
    for (const shared of [false, true]) {
      const find = prepareUniqueRoundLookup([ball, hoop], shared);
      assert.equal(find("hoop"), hoop);
      assert.equal(find("net"), undefined);
      assert.equal(find(undefined), undefined);
    }
  });

  test("treats a repeated id as ambiguous, even for the same object twice", (): void => {
    for (const shared of [false, true]) {
      const find = prepareUniqueRoundLookup([ball, hoop, ball], shared);
      assert.equal(find("ball"), undefined);
      assert.equal(find("hoop"), hoop);
    }
  });
});
