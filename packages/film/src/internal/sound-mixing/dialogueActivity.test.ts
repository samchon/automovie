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

test("keeps the mouth closed for silence and for noise below the gate", (): void => {
  assert.deepEqual(dialogueActivity([0, 0]), [0, 0]);
  assert.deepEqual(dialogueActivity([1e-5, 1e-5]), [0, 0]);
  assert.deepEqual(dialogueActivity([]), []);
});
