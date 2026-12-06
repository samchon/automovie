import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { blackKeyboardConstruction } from "./blackKeyboardConstruction";

describe("blackKeyboardConstruction", (): void => {
  test("starts the 88 at A, A sharp, B, then C, C sharp", (): void => {
    assert.deepEqual([1, 2, 3, 4, 5].map(blackKeyboardConstruction), [false, true, false, false, true]);
  });

  test("blacks 36 of the 88 and ends on a white C", (): void => {
    const keys: number[] = Array.from({ length: 88 }, (_, k: number): number => k + 1);
    assert.equal(keys.filter(blackKeyboardConstruction).length, 36);
    assert.equal(blackKeyboardConstruction(88), false);
  });

  test("repeats the octave's two-and-three pattern every 12 keys", (): void => {
    // C4 is key 40: C, C#, D, D#, E, F, F#, G, G#, A, A#, B.
    const octave: boolean[] = [false, true, false, true, false, false, true, false, true, false, true, false];
    for (let start: number = 4; start + 11 <= 88; start += 12)
      assert.deepEqual(
        octave.map((_, k: number): boolean => blackKeyboardConstruction(start + k)),
        octave,
        `octave from key ${start}`,
      );
  });
});
