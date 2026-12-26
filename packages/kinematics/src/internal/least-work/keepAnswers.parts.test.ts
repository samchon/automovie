import type { IAutoMovieMotionInterval, IAutoMovieResolvedPieces, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsBaseChecking as Checking } from "../../services/AutoMovieKinematicsBaseChecking";
import { standCurve } from "../curve-writing/standCurve";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";

/** Length of the time in which an arm swings aside and back, seconds. */
const SWING: number = 0.1;

/**
 * Two arms 2 m apart that stand upright, each held at its tip until a second. The first one swings aside by
 * a degree from some seconds on.
 */
function look(end: number, off: number, ...swings: readonly number[]): Checking.IProps {
  const { staging, schedule, reads } = timeStaging({
    ...TRIAL_SETTING, id: "arms", end: atMoment("end"),
    bodies: ["first", "second"].map((id, index) =>
      placeBody(id, createReachRig(id, ["y", "y"], 0.5, 0), { place: { ...TRIAL_ORIGIN, position: { x: 2 * index, y: 0, z: 0 } } }, true)),
    statements: [
      momentAt("start", 0), momentAt("off", off), momentAt("end", end),
      ...["first", "second"].map((id, index) =>
        meetAt(`holds ${id}`, spanOf(atMoment("start"), atMoment("off")), offsetFrom(TRIAL_WORLD, { x: 2 * index, y: 0, z: 1 }), onBody(id, "tip"))),
    ],
  });
  const interval: IAutoMovieMotionInterval = { start: 0, end };
  // The knots stand where a swing can begin and end, whether there is one or not.
  const knots: readonly number[] = Array.from({ length: end }, (_, second) => [second, second + SWING]).flat().concat(end);
  const turning = (isSwinging: boolean): IAutoMovieStagedCurve => ({
    kind: "scalar", width: 1, times: Float64Array.from(knots),
    coefficients: Float64Array.from(knots.slice(1).flatMap((_, index) =>
      (isSwinging && swings.includes(knots[index]!) ? [0, 4 / SWING, -4 / (SWING * SWING), 0] : [0, 0, 0, 0]))),
  });
  const pieces: readonly IAutoMovieResolvedPieces[] = [0, 1].map((body) => ({
    body, interval, holder: -1, still: new Float64Array(2),
    place: standCurve("place", [2 * body, 0, 0], interval), attitude: standCurve("attitude", [0, 0, 0, 1], interval),
    coordinates: [turning(body === 0), turning(false)],
  }));
  return { staging, schedule, reads, pieces, interval, masses: [], clearances: [], wanted: [], last: null };
}

/** Check a movement first and behind another one, and tell what was tested anew behind it. */
function recheck(before: Checking.IProps, now: Checking.IProps): IRechecked {
  const checked: Checking.IChecked = acceptStaged(Checking.check(before));
  const cold: Checking.IChecked = acceptStaged(Checking.check(now));
  const warm: Checking.IChecked = acceptStaged(Checking.check({ ...now, last: { ...before, checked } }));
  assert.deepEqual(warm, cold);
  const known: ReadonlySet<unknown> = new Set(checked.answers.requirements.flatMap(({ parts = [] }) => parts));
  return {
    checked, warm,
    tested: warm.answers.requirements.flatMap(({ asked, parts = [] }) =>
      parts.filter((one) => !known.has(one)).map(({ start, end }) => ({ name: asked!.name, start, end }))),
  };
}

describe("What a look behind another one tests", (): void => {
  test("is the time that a correction changed, however long the movement is", (): void => {
    const [short, long] = [10, 20].map((end) => {
      const { tested, warm } = recheck(look(end, 3), look(end, 3, 4));
      for (const { start, end: until } of tested) assert.ok(start < 4 + SWING && until > 4, `${start} s to ${until} s`);
      // The other arm is not asked again at all.
      for (const { name } of tested) assert.match(name, /^first\//);
      return { tested: tested.length, whole: warm.answers.requirements.flatMap(({ parts = [] }) => parts).length };
    });
    assert.ok(short!.tested > 0);
    assert.equal(long!.tested, short!.tested);
    assert.ok(long!.whole > 1.5 * short!.whole, JSON.stringify([short, long]));
  });

  test("leaves a hold alone in the seconds before a correction, with the same bits", (): void => {
    const { tested, checked, warm } = recheck(look(10, 3, 1), look(10, 3, 1, 2));
    const index: number = warm.answers.requirements.findIndex(({ violations }) => violations.some(({ statement }) => statement >= 0));
    assert.ok(index >= 0);
    const [was, is] = [checked, warm].map(({ answers }) => answers.requirements[index]!);
    // Knots within a rest cut nothing, so a hold has one part before, in and behind each swing.
    const spansOf = (parts: readonly { readonly start: number; readonly end: number }[]) => parts.map(({ start, end }) => [start, end]);
    assert.deepEqual(spansOf(was!.parts!), [[0, 1], [1, 1 + SWING], [1 + SWING, 3]]);
    assert.deepEqual(spansOf(tested.filter((one) => one.name === is!.asked!.name)), [[1 + SWING, 2], [2, 2 + SWING], [2 + SWING, 3]]);
    for (const part of [0, 1]) assert.equal(is!.parts![part], was!.parts![part]);
  });

  test("begins at the first second that changed when the times are other ones", (): void => {
    // The end moves, and so does the phase behind the hold. The hold and everything before its end stand.
    const later = recheck(look(10, 3, 1), look(12, 3, 1));
    assert.ok(later.tested.length > 0);
    for (const { start } of later.tested) assert.ok(start >= 3 - 1, `${start} s`);
    for (const [index, one] of later.warm.answers.requirements.entries())
      if (/^\d/.test(one.asked!.name)) assert.equal(one, later.checked.answers.requirements[index]);
    // A hold that ends later is another one, and the swing within it is read again.
    const longer = recheck(look(10, 3, 1), look(10, 4, 1));
    assert.ok(longer.tested.some(({ name, start }) => /^\d/.test(name) && start === 1));
  });
});

/** What a look found behind another one, and what of it was not taken over. */
interface IRechecked {
  readonly checked: Checking.IChecked;
  readonly warm: Checking.IChecked;
  readonly tested: readonly { readonly name: string; readonly start: number; readonly end: number }[];
}
