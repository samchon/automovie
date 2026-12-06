import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { tokenizePhonemes } from "./tokenizePhonemes";

describe("tokenizePhonemes", (): void => {
  test("takes the longest IPA symbol at each point and skips stress, length and spaces", (): void => {
    assert.deepEqual(tokenizePhonemes("ˈtʃiːz", 0), ["tʃ", "i", "z"]);
    assert.deepEqual(tokenizePhonemes("t͡ʃ a", 0), ["t͡ʃ", "a"]);
    assert.deepEqual(tokenizePhonemes("ˌhɛˈloʊ", 0), ["h", "ɛ", "l", "o", "ʊ"]);
  });

  test("normalizes to NFC before matching, so a decomposed letter is judged composed", (): void => {
    assert.throws((): string[] => tokenizePhonemes("e\u0301", 0), /"\u00e9" \(U\+00E9\)/);
  });

  test("refuses a symbol outside the table, naming the chunk and code point", (): void => {
    assert.throws((): string[] => tokenizePhonemes("aqa", 3), /chunk 3 contains "q" \(U\+0071\)/);
  });
});
