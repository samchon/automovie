import assert from "node:assert/strict";
import { test } from "vitest";

import { dialogueActivity } from "./dialogueActivity";

test("moves the mouth alike for a quiet and a loud recording of one line", (): void => {
  const line: number[] = [0.2, 0.1, 0.02, 0, 0.15];
  const loud: number[] = dialogueActivity(line);
  const quiet: number[] = dialogueActivity(line.map((level) => level * 0.1));
  assert.ok(loud.every((value, i) => Math.abs(value - quiet[i]!) < 1e-9));
  assert.ok(loud.every((value) => value >= 0 && value <= 1));
  assert.ok(loud[0]! > loud[1]! && loud[1]! > loud[2]! && loud[3] === 0);
});

test("opens the mouth between the two levels of its speaker", (): void => {
  // Two frames alike set the loudness, and the third lies 20 dB below it. Its
  // own energy lowers the mean only under the gate, so it does not count.
  const line: number[] = [0.1, 0.1, 0.01];
  function close(actual: number[], expected: number[]): void {
    assert.ok(expected.every((value, i) => Math.abs(value - actual[i]!) < 1e-9));
  }
  close(dialogueActivity(line), [27 / 30, 27 / 30, 7 / 30]);
  close(dialogueActivity(line, { closedBelowDb: 25, openAboveDb: 0 }), [1, 1, 0.2]);
  close(dialogueActivity(line, { closedBelowDb: 10, openAboveDb: 10 }), [0.5, 0.5, 0]);
  assert.throws(() => dialogueActivity(line, { closedBelowDb: 2, openAboveDb: -2 }));
});

test("keeps the mouth closed for silence and for noise below the gate", (): void => {
  assert.deepEqual(dialogueActivity([0, 0]), [0, 0]);
  assert.deepEqual(dialogueActivity([1e-5, 1e-5]), [0, 0]);
  assert.deepEqual(dialogueActivity([]), []);
});
