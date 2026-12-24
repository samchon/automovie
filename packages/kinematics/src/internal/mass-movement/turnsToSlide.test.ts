import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { ILevelContact } from "./ILevelContact";
import { turnsToSlide } from "./turnsToSlide";

const slide = (start: number, end: number, x: number): AutoMovieKinematicsMassMovement.ISlide => {
  const against: IAutoMovieStagedCurve = { kind: "place", width: 3, times: Float64Array.of(start, end), coefficients: Float64Array.of(x, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0) };
  return { interval: { start, end }, friction: 0.4, against };
};
const phase = (...contacts: readonly (readonly [number, readonly AutoMovieKinematicsMassMovement.ISlide[]])[]): Parameters<typeof turnsToSlide>[0] =>
  ({ contacts: contacts.map(([relation, slid]) => ({ relation, slid }) as unknown as ILevelContact) });

test("friction jumps where a slip begins, ends or turns round, and nowhere else", (): void => {
  const rests = phase([0, []]);
  assert.equal(turnsToSlide(phase([0, [slide(0, 1, 1)]]), rests, 1), true);
  assert.equal(turnsToSlide(rests, phase([0, [slide(1, 2, 1)]]), 1), true);
  assert.equal(turnsToSlide(phase([0, [slide(0, 1, 1)]]), phase([0, [slide(1, 2, 1)]]), 1), false);
  assert.equal(turnsToSlide(phase([0, [slide(0, 1, 1)]]), phase([0, [slide(1, 2, -1)]]), 1), true);
  // Inside of one phase it is asked with that phase twice.
  const both = phase([0, [slide(0, 1, 1), slide(1, 2, -1)]]);
  assert.deepEqual([turnsToSlide(both, both, 1), turnsToSlide(both, both, 0.5)], [true, false]);
  // A contact that leaves takes its load with it, whatever it did.
  assert.equal(turnsToSlide(phase([0, [slide(0, 1, 1)]], [1, []]), phase([1, []]), 1), false);
});
