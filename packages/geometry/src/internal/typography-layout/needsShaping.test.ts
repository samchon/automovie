import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { composeMarks } from "./composeMarks";
import { needsShaping } from "./needsShaping";

/** One letter of each script whose letters join their neighbours, by the Unicode Standard. */
const JOINING: readonly (readonly [script: string, letter: string])[] = [
  ["Arabic", "\u0628"],
  ["Syriac", "\u0712"],
  ["N'Ko", "\u07CA"],
  ["Mandaic", "\u0841"],
  ["Mongolian", "\u1820"],
  ["Phags-pa", "\uA840"],
  ["Manichaean", "\u{10AC0}"],
  ["Psalter Pahlavi", "\u{10B80}"],
  ["Hanifi Rohingya", "\u{10D00}"],
  ["Sogdian", "\u{10F30}"],
  ["Old Uyghur", "\u{10F70}"],
  ["Chorasmian", "\u{10FB0}"],
  ["Adlam", "\u{1E922}"],
];

/** One letter of scripts that run from right to left without joining. */
const RIGHT_TO_LEFT: readonly (readonly [script: string, letter: string])[] = [
  ["Hebrew", "\u05D0"],
  ["Thaana", "\u0780"],
  ["Samaritan", "\u0800"],
  ["Nabataean", "\u{10880}"],
  ["Hatran", "\u{108E0}"],
  ["Phoenician", "\u{10900}"],
  ["Old South Arabian", "\u{10A60}"],
  ["Yezidi", "\u{10E80}"],
  ["Elymaic", "\u{10FE0}"],
  ["Mende Kikakui", "\u{1E800}"],
];

/** One letter of scripts whose letters stand alone from left to right. */
const STANDING: readonly (readonly [script: string, letter: string])[] = [
  ["Latin", "\u00E9"],
  ["Greek", "\u03A9"],
  ["Cyrillic", "\u0416"],
  ["Armenian", "\u0531"],
  ["Georgian", "\u10D0"],
  ["Han", "\u6771"],
  ["Hiragana", "\u3042"],
  ["Katakana", "\u30AB"],
  ["Hangul", "\uAC00"],
];

describe("needsShaping", (): void => {
  test.each([...JOINING, ...RIGHT_TO_LEFT])("a letter of %s needs shaping", (_script: string, letter: string): void => {
    assert.equal(needsShaping(letter), true);
    assert.equal(needsShaping(`abc 12 ${letter}`), true);
  });

  test.each(STANDING)("a letter of %s needs none", (_script: string, letter: string): void => {
    assert.equal(needsShaping(letter), false);
    assert.equal(needsShaping(`abc 12 ${letter}`), false);
  });

  test("ASCII is never composed, and text composed before is not composed again", (): void => {
    const own = String.prototype.replace;
    let read: number = 0;
    String.prototype.replace = function (this: string, ...given: unknown[]): string {
      read += this.length;
      return Reflect.apply(own, this, given);
    };
    try {
      for (const count of [64, 128]) {
        const plain: string = "a".repeat(count);
        read = 0;
        assert.equal(needsShaping(plain), false);
        assert.equal(read, 0);
        composeMarks(plain);
        assert.equal(read, count, "composing first reads the whole text");

        const accented: string = "\u00E9".repeat(count);
        read = 0;
        assert.equal(needsShaping(accented, composeMarks(accented)), false);
        assert.equal(read, count);
        read = 0;
        composeMarks(accented);
        assert.equal(needsShaping(accented), false);
        assert.equal(read, 2 * count, "two compositions read the text twice");
      }
    } finally {
      String.prototype.replace = own;
    }
  });
});
