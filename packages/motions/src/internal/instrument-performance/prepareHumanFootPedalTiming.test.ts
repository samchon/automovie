import { prepareHumanFootPedalTiming } from "./prepareHumanFootPedalTiming";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

function refusal(axis: string): (error: unknown) => boolean {
  return (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal && error.axis === axis;
}

test("ramps one press from the action start to its end", () => {
  assert.deepEqual(prepareHumanFootPedalTiming([{ start: 1, end: 2 }], 3, undefined), {
    strokes: [{ start: 0, peak: 1, release: 2, end: 3, share: 1 }],
    contactStart: 0,
    contactEnd: 3,
    events: [
      { name: "down1", time: 1 },
      { name: "up1", time: 2 },
    ],
  });
});

test("shares the midpoint of a gap between two presses", () => {
  const timing = prepareHumanFootPedalTiming([{ start: 1, end: 2, share: 0.5 }, { start: 3, end: 4 }], 5, undefined);
  assert.deepEqual(timing.strokes, [
    { start: 0, peak: 1, release: 2, end: 2.5, share: 0.5 },
    { start: 2.5, peak: 3, release: 4, end: 5, share: 1 },
  ]);
});

test("stages the raised transfer around authored first and last ramps", () => {
  const timing = prepareHumanFootPedalTiming(
    [{ attack: 0.5, start: 1, end: 2, released: 4.5 }],
    5,
    { start: 0.2, end: 4.8, clearance: 0.05 },
  );
  assert.equal(timing.contactStart, 0.5);
  assert.equal(timing.contactEnd, 4.5);
  assert.deepEqual(timing.events.map(({ name }) => name), [
    "pedalApproach", "attack1", "down1", "up1", "released1", "pedalReturn",
  ]);
});

test("refuses an empty drive, overlapping holds and a share outside zero to one", () => {
  assert.throws(() => prepareHumanFootPedalTiming([], 3, undefined), refusal("presses"));
  assert.throws(() => prepareHumanFootPedalTiming([{ start: 0, end: 1 }], 3, undefined), refusal("presses[0]"));
  assert.throws(() => prepareHumanFootPedalTiming([{ start: 1, end: 2 }, { start: 1.5, end: 2.5 }], 3, undefined), refusal("presses[1]"));
  assert.throws(() => prepareHumanFootPedalTiming([{ start: 1, end: 2, share: 1.5 }], 3, undefined), refusal("presses[0]"));
  assert.throws(() => prepareHumanFootPedalTiming([{ start: 1, end: 3 }], 3, undefined), refusal("presses[0]"));
});

test("refuses a transfer that leaves after the first ramp or without clearance", () => {
  const press = [{ attack: 0.5, start: 1, end: 2, released: 4.5 }];
  assert.throws(() => prepareHumanFootPedalTiming(press, 5, { start: 0.5, end: 4.8, clearance: 0.05 }), refusal("staging"));
  assert.throws(() => prepareHumanFootPedalTiming(press, 5, { start: 0.2, end: 4.8, clearance: 0 }), refusal("staging"));
});
