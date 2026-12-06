import type { IAutoMovieAffordance } from "@automovie/interface";

import { prepareInstrumentStringContact } from "./prepareInstrumentStringContact";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { testAffordance } from "../../../../../tooling/test-runner/src/support/motions/testAffordance";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

const LENGTH: number = 0.65;
const STRING: IAutoMovieAffordance = testAffordance("string1", "bar", { x: 0, y: 0, z: 0 }, undefined, { length: LENGTH });
const ACROSS = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

function contact(...others: IAutoMovieAffordance[]) {
  return prepareInstrumentStringContact(
    new Map([STRING, ...others].map((item): [string, IAutoMovieAffordance] => [item.id, item])),
    STRING,
  );
}

function refusal(axisValue: string): (error: unknown) => boolean {
  return (error: unknown): boolean =>
    error instanceof AutoMovieMotionHumanRefusal && error.kind === "affordance" && error.value === axisValue;
}

test("stops a bare string midway between equal-tempered frets", () => {
  // Fret n lies L (1 - 2^(-n / 12)) from the nut, and the nut at -L / 2.
  const fret = (n: number): number => LENGTH * (1 - 2 ** (-n / 12));
  const string = contact();
  for (const n of [1, 5, 12]) {
    const expected: number = -LENGTH / 2 + (fret(n - 1) + fret(n)) / 2;
    assert.ok(Math.abs(string.stop(n) - expected) < 1e-12, `fret ${n}`);
  }
});

test("stops a fretted string where the fret bar crosses it", () => {
  const string = contact(testAffordance("fret1", "bar", { x: -0.2, y: 0, z: 0 }, ACROSS, { length: 0.05 }));
  assert.ok(Math.abs(string.stop(1) - -0.2) < 1e-12);
  assert.throws(() => string.stop(2), refusal("fret2"));
});

test("refuses a fret bar that runs along the string", () => {
  const string = contact(
    testAffordance("fret1", "bar", { x: -0.2, y: 0, z: 0 }, ACROSS, { length: 0.05 }),
    testAffordance("fret2", "bar", { x: -0.1, y: 0, z: 0 }, undefined, { length: 0.05 }),
  );
  assert.throws(() => string.stop(2), refusal("fret2"));
});

test("sounds a quarter length off centre without a soundboard", () => {
  assert.equal(contact().sound(), LENGTH / 4);
});

test("sounds over the soundboard centre's projection, inside the string", () => {
  assert.ok(Math.abs(contact(testAffordance("body", "surface", { x: 0.1, y: 0.05, z: 0 })).sound() - 0.1) < 1e-12);
  assert.throws(() => contact(testAffordance("body", "surface", { x: 0.4, y: 0, z: 0 })).sound(), refusal("body"));
});
