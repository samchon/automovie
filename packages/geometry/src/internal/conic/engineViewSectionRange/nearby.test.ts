import assert from "node:assert/strict";
import { test } from "vitest";
import { measure } from "./measure";
import { nearby } from "./nearby";

const E: number = Math.SQRT2 - 1;
const box = { extents: [1, 1, 1, 1] as [number, number, number, number] };

test("accepts the ellipse within the tolerance of its girth", (): void => {
  const family = nearby(box, [0, 0, 0, 0], measure(box, [E, E, E, E]).girth + 5e-7);
  assert.notEqual(family.accepted, undefined);
  assert.equal(family.range, null);
});

test("brackets a nearby girth between two admitted shoulders with their own girths", (): void => {
  // The circle's girth 2 pi lies between the two requested ones, so the ellipse shoulder ends both brackets.
  for (const [girth, ellipse] of [[6.5, 0], [6.1, 1]] as const) {
    const { shoulder, girth: ends } = nearby(box, [0, 0, 0, 0], girth).range!;
    assert.equal(shoulder[ellipse], E);
    assert.ok(0 < shoulder[0] && shoulder[0] < shoulder[1] && shoulder[1] < 1);
    assert.ok(ends[0] <= girth && girth <= ends[1]);
    shoulder.forEach((r: number, i: number): void => assert.equal(ends[i], measure(box, [r, r, r, r]).girth));
  }
});

test("leaves the range open when the probe does not bracket the girth", (): void => {
  assert.equal(nearby(box, [0, 0, 0, 0], 7.99).range, null);
});

test("reads any shoulder of the family", (): void => {
  const family = nearby(box, [0.01, 0, 0, 0], 6.5);
  const trial = family.at(0.3);
  assert.deepEqual(trial.source.shoulders, [0.31, 0.3, 0.3, 0.3]);
  assert.equal(trial.fault, null);
});
