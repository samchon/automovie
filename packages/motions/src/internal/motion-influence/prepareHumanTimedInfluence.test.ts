import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanTimedInfluence } from "./prepareHumanTimedInfluence";

/** Instants `open` at 1 s, `close` at 3 s and `late` at 5 s. */
const AT = (instant: "open" | "close" | "late"): number => ({ open: 1, close: 3, late: 5 })[instant];

function refuses(axis: string, value: unknown): (error: unknown) => boolean {
  return (error: unknown): boolean =>
    error instanceof AutoMovieMotionHumanRefusal &&
    error.kind === "parameter" &&
    error.axis === axis &&
    error.value === value;
}

test("opens and closes at its instants, with the authored ramps and peak", () => {
  assert.deepEqual(
    prepareHumanTimedInfluence(AT, { start: "open", end: "close", rise: 0.5, fall: 1.5, peak: 0 }),
    { start: 1, end: 3, rise: 0.5, fall: 1.5, peak: 0 },
  );
});

test("ramps an unramped window by one share of its length at each end, at full weight", () => {
  const short = prepareHumanTimedInfluence(AT, { start: "open", end: "close" });
  const long = prepareHumanTimedInfluence(AT, { start: "open", end: "late" });
  assert.equal(short.rise, short.fall);
  assert.equal(short.peak, 1);
  // The default ramp scales with the window: twice the window, twice the ramp.
  assert.equal(long.rise, 2 * short.rise);
  assert.ok(short.rise > 0 && short.rise < 1);
});

test("refuses a window that does not close after it opens", () => {
  assert.throws(
    (): unknown => prepareHumanTimedInfluence(AT, { start: "close", end: "close" }),
    refuses("end", "close"),
  );
});

test("refuses a negative ramp, a fall past the window and a rise past what the fall leaves", () => {
  assert.throws(
    (): unknown => prepareHumanTimedInfluence(AT, { start: "open", end: "close", rise: 0, fall: -1 }),
    refuses("fall", -1),
  );
  assert.throws(
    (): unknown => prepareHumanTimedInfluence(AT, { start: "open", end: "close", rise: 0, fall: 2.5 }),
    refuses("fall", 2.5),
  );
  assert.throws(
    (): unknown => prepareHumanTimedInfluence(AT, { start: "open", end: "close", rise: -0.1, fall: 0 }),
    refuses("rise", -0.1),
  );
  // The 2 s window less a 0.5 s fall leaves the rise 1.5 s, so 1.6 s is refused.
  assert.throws(
    (): unknown => prepareHumanTimedInfluence(AT, { start: "open", end: "close", rise: 1.6, fall: 0.5 }),
    (error: unknown): boolean =>
      refuses("rise", 1.6)(error) &&
      (error as AutoMovieMotionHumanRefusal).feasible !== null &&
      JSON.stringify((error as AutoMovieMotionHumanRefusal).feasible) ===
        JSON.stringify({ kind: "range", minimum: 0, maximum: 1.5, unit: "s" }),
  );
  // Ramps that exactly fill the window are admitted.
  assert.equal(
    prepareHumanTimedInfluence(AT, { start: "open", end: "close", rise: 1, fall: 1 }).fall,
    1,
  );
});

test("fills the window with ramps that meet at an inner instant when the rise is the rest of it", () => {
  // A punch's trunk turn rises from the start to the impact and falls from
  // the impact to the end. Read as two spans, these instants sum 1.1e-16 s
  // past the window, as the kickboxing round's novice uppercut did; given as
  // the window's rest after the fall, the rise fills it exactly.
  const instants = { start: 0.3, impact: 0.9, end: 1.1 };
  const at = (instant: keyof typeof instants): number => instants[instant];
  const fall: number = instants.end - instants.impact;
  const window: number = instants.end - instants.start;
  const rest: number = window - fall;
  assert.deepEqual(
    prepareHumanTimedInfluence(at, { start: "start", end: "end", rise: rest, fall }),
    { start: 0.3, end: 1.1, rise: rest, fall, peak: 1 },
  );
  const apart: number = instants.impact - instants.start;
  assert.ok(apart > rest, "the case must overshoot its window by rounding");
  // A rise read apart overshoots only by that rounding: it is admitted and
  // pinned to the room the fall leaves, so the ramps still meet exactly.
  assert.deepEqual(
    prepareHumanTimedInfluence(at, { start: "start", end: "end", rise: apart, fall }),
    { start: 0.3, end: 1.1, rise: rest, fall, peak: 1 },
  );
  // A rise materially past the rest is still refused.
  assert.throws(
    (): unknown => prepareHumanTimedInfluence(at, { start: "start", end: "end", rise: rest + 0.01, fall }),
    refuses("rise", rest + 0.01),
  );
  // A fall that overshoots the window by rounding is pinned to the window
  // before checking the rise, so a zero rise stays 0 rather than going negative.
  const wideFall: number = window + Number.EPSILON;
  assert.deepEqual(
    prepareHumanTimedInfluence(at, { start: "start", end: "end", rise: 0, fall: wideFall }),
    { start: 0.3, end: 1.1, rise: 0, fall: window, peak: 1 },
  );
});

test("refuses a peak outside zero to one", () => {
  assert.throws(
    (): unknown => prepareHumanTimedInfluence(AT, { start: "open", end: "close", peak: 1.5 }),
    refuses("peak", 1.5),
  );
  assert.throws(
    (): unknown => prepareHumanTimedInfluence(AT, { start: "open", end: "close", peak: -0.5 }),
    refuses("peak", -0.5),
  );
});
