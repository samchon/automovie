import assert from "node:assert/strict";
import { test } from "vitest";
import { IPA_FEATURES } from "./IPA_FEATURES";
import { IPA_FEATURE_NAMES } from "./IPA_FEATURE_NAMES";
import { readPhonemes } from "./readPhonemes";

/** Each sound with its mouth shape, such as "m:PP a:aa". */
function shapes(phonemes: string): string {
  return readPhonemes(phonemes, 0).map(({ phoneme, viseme }): string => `${phoneme}:${viseme}`).join(" ");
}

test("reads the longest sound, with or without its tie, and skips stress, length, tone and spaces", (): void => {
  assert.equal(shapes("ˈtʃiːz"), "tʃ:CH i:I z:SS");
  assert.equal(shapes("t͡ʃ a"), "t͡ʃ:CH a:aa");
  assert.equal(shapes("ˌhɛˈloʊ"), "h:sil ɛ:E l:nn o:O ʊ:U");
  assert.equal(shapes("æpt"), "æ:aa p:PP t:DD");
  assert.equal(shapes("k\u0361pa"), "k\u0361p:PP a:aa");
  assert.equal(shapes("ma˥˩.e\u0301"), "m:PP a:aa é:E");
});

test("reads the sounds of other languages", (): void => {
  // Korean 안녕하세요, French peu and bon, Mandarin jin, Hindi phal, Zulu with a click, Arabic with a throat sound.
  assert.equal(shapes("annjʌŋhasejo"), "a:aa n:nn n:nn j:I ʌ:aa ŋ:kk h:sil a:aa s:SS e:E j:I o:O");
  assert.equal(shapes("ɯ"), "ɯ:I");
  assert.equal(shapes("pø"), "p:PP ø:O");
  assert.equal(shapes("bɔ\u0303"), "b:PP ɔ\u0303:O");
  assert.equal(shapes("tɕin"), "tɕ:CH i:I n:nn");
  assert.equal(shapes("pʰal"), "pʰ:PP a:aa l:nn");
  assert.equal(shapes("ǃaʕ"), "ǃ:DD a:aa ʕ:kk");
  assert.equal(shapes("çy"), "ç:kk y:U");
});

test("every sound made with closed lips closes them, and rounding a vowel rounds the lips", (): void => {
  const at = (name: (typeof IPA_FEATURE_NAMES)[number]): number => IPA_FEATURE_NAMES.indexOf(name);
  for (const [symbol, features] of IPA_FEATURES) {
    assert.equal(features.length, IPA_FEATURE_NAMES.length);
    const [read, ...rest] = readPhonemes(symbol, 0);
    assert.equal(rest.length, 0);
    const viseme: string = read!.viseme;
    if (features[at("lab")] === "+" && features[at("cont")] === "-") assert.equal(viseme, "PP");
    if (features[at("syl")] === "+") assert.equal(viseme === "O" || viseme === "U", features[at("round")] === "+");
  }
});

test("refuses a letter outside the alphabet, naming the chunk and code point", (): void => {
  assert.throws((): unknown => readPhonemes("aЖa", 3), /chunk 3 contains "Ж" \(U\+0416\)/);
});
