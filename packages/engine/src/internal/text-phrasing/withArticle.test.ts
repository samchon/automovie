import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { withArticle } from "./withArticle";

describe("withArticle", (): void => {
  test("puts an before a vowel letter and a before a consonant", (): void => {
    assert.deepEqual(
      ["area", "opening", "spot", "point", "door"].map(withArticle),
      ["an area", "an opening", "a spot", "a point", "a door"],
    );
  });

  test("ignores the letter's case and keeps the subject's", (): void => {
    assert.equal(withArticle("Ice"), "an Ice");
  });

  test("gives the empty subject the consonant article", (): void => {
    assert.equal(withArticle(""), "a ");
  });
});
