import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMovement } from "../leg-solving/IMovement";
import { leadInWorld } from "./leadInWorld";

const entry = (body: number, start: number, end: number, ...axes: readonly "bearer"[]): IMovement.ILed =>
  ({ body, interval: { start, end }, ...(axes.length ? { in: axes[0]! } : {}) });

test.each<[string, readonly IMovement.ILed[], boolean]>([
  ["nothing leads it", [], true],
  ["another body is led", [entry(1, 0, 4)], true],
  ["it is led for a part of the time", [entry(0, 1, 2)], true],
  ["it is led in the world already", [entry(0, 0, 4)], false],
  ["it is led in the axes of its bearer", [entry(0, 0, 4, "bearer")], true],
  ["a bearer took it over for a part since", [entry(0, 0, 4), entry(0, 1, 2, "bearer")], true],
  ["a bearer took it over at another time", [entry(0, 0, 4), entry(0, 3, 4, "bearer")], false],
  ["the world came after its bearer", [entry(0, 1, 2, "bearer"), entry(0, 0, 4)], false],
])("curves in the world lead a root from 1 to 3 s where %s: a new entry is %#", (_, led, isNew): void => {
  const time = { start: 1, end: 3 };
  const after = leadInWorld(led, 0, time);
  assert.deepEqual(after, isNew ? [...led, { body: 0, interval: time }] : led);
  assert.equal(leadInWorld(after, 0, time), after);
});
