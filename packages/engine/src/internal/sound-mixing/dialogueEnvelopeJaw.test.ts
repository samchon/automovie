import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { dialogueEnvelopeJaw } from "./dialogueEnvelopeJaw";

// Linear in dB from closed at -50 dBFS to 12 mm at -20 dBFS.
describe("dialogueEnvelopeJaw", (): void => {
  test("stays closed at silence and at or below the floor", (): void => {
    assert.equal(dialogueEnvelopeJaw(0), 0);
    assert.equal(dialogueEnvelopeJaw(10 ** (-60 / 20)), 0);
    assert.ok(Math.abs(dialogueEnvelopeJaw(10 ** (-50 / 20))) < 1e-12);
  });

  test("opens linearly in dB and saturates at the full level", (): void => {
    assert.ok(Math.abs(dialogueEnvelopeJaw(10 ** (-35 / 20)) - 6) < 1e-12);
    assert.ok(Math.abs(dialogueEnvelopeJaw(0.1) - 12) < 1e-12);
    assert.equal(dialogueEnvelopeJaw(1), 12);
  });

  test("opens the jaw with the frame level", (): void => {
    assert.deepEqual(dialogueEnvelopeJaw(0), 0, "silence");
    assert.deepEqual(dialogueEnvelopeJaw(1e-9), 0, "floor");
    const full: number = dialogueEnvelopeJaw(1);
    assert.equal(full > 0, true, "open");
    assert.deepEqual(dialogueEnvelopeJaw(10), full, "cap");
    const openings: number[] = [0.001, 0.01, 0.1, 1].map(
      dialogueEnvelopeJaw,
    );
    assert.equal(
      openings.every(
        (value: number, index: number): boolean =>
          index === 0 || value >= openings[index - 1]!,
      ),
      true,
      "monotone",
    );
    assert.equal(
      Math.abs(dialogueEnvelopeJaw(0.1) - 12) <= 1e-6,
      true,
      "full opening at -20 dBFS",
    );
    assert.deepEqual(
      dialogueEnvelopeJaw(0.5),
      12,
      "louder is no wider",
    );
    const middle: number = dialogueEnvelopeJaw(
      10 ** (-35 / 20),
    );
    assert.equal(middle > 0 && middle < 12, true, "between floor and full");
  });
});
