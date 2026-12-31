import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanFold } from "./IHumanFold";
import { runHumanFold } from "./runHumanFold";

/** Half of a hip 330 mm broad, with the bone at 0 and the seat 130 behind it. */
const FOLD: Pick<IHumanFold, "seat"> = { seat: { outside: 165, front: 90, back: -130, flat: 1 } };
/** Way from the seat down to the fold, in millimetres. */
const WAY: number = 89;

test("one stated fold ends at its own lateral projection while the anterior thigh stays free", () => {
  for (const length of [85, 112]) {
    const fold = { ...FOLD, scale: length / (FOLD.seat.outside * runHumanFold.reach) };
    assert.ok(runHumanFold(fold, [length - 1, -100], 0).held > 0);
    assert.equal(runHumanFold(fold, [length + 1, -100], 0).held, 0);
    assert.deepEqual(runHumanFold(fold, [length / 2, 85], 0), { rise: 0, held: 0 });
  }
});
/** Rise of the fold in millimetres on the back of the thigh, and how firmly it is held. */
const behind = (left: number): readonly [rise: number, held: number] => {
  const { rise, held } = runHumanFold(FOLD, [left, -100], 0);
  return [WAY * rise, held];
};

test.each([[17.5, 10], [45, 2], [90, 4], [110, 10], [125, 16]])("the fold rises beside its lowest point, %d mm from the middle by about %d", (left, rise): void => {
  // The heights are estimates to some millimetres.
  assert.ok(Math.abs(behind(left)[0] - rise) < 3, `${behind(left)[0].toFixed(1)}`);
});

test("bands hold the fold inside, and outside it opens", (): void => {
  assert.equal(behind(60)[1], 1);
  assert.equal(behind(20)[1], 1);
  assert.ok(behind(90)[1] < 1 && behind(90)[1] > behind(115)[1]);
  assert.equal(behind(130)[1], 0);
});

test.each([["the front", [80, 60]], ["the outer side", [165, 0]]] as const)("%s has no fold", (_, point): void => {
  assert.deepEqual(runHumanFold(FOLD, point, 0), { rise: 0, held: 0 });
});
