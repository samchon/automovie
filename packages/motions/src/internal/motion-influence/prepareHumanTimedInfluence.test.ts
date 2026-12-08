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

test("refuses ramps that are negative or overrun the window together, the rise first", () => {
  assert.throws(
    (): unknown => prepareHumanTimedInfluence(AT, { start: "open", end: "close", rise: -0.1, fall: 0 }),
    refuses("rise", -0.1),
  );
  assert.throws(
    (): unknown => prepareHumanTimedInfluence(AT, { start: "open", end: "close", rise: 1.5, fall: 1 }),
    refuses("rise", 1.5),
  );
  assert.throws(
    (): unknown => prepareHumanTimedInfluence(AT, { start: "open", end: "close", rise: 0, fall: -1 }),
    refuses("fall", -1),
  );
  // Ramps that exactly fill the window are admitted.
  assert.equal(
    prepareHumanTimedInfluence(AT, { start: "open", end: "close", rise: 1, fall: 1 }).fall,
    1,
  );
});

test("admits ramps that meet at an inner instant past the window's rounding, trimming the fall", () => {
  // A punch's trunk turn rises from the start to the impact and falls from
  // the impact to the end; read as two spans, these instants sum 1.1e-16 s
  // past the window, as the kickboxing round's novice uppercut did.
  const instants = { start: 0.3, impact: 0.9, end: 1.1 };
  const at = (instant: keyof typeof instants): number => instants[instant];
  const rise: number = instants.impact - instants.start;
  const fall: number = instants.end - instants.impact;
  const window: number = instants.end - instants.start;
  assert.ok(rise + fall > window, "the case must overshoot its window by rounding");
  const influence = prepareHumanTimedInfluence(at, { start: "start", end: "end", rise, fall });
  assert.equal(influence.rise, rise);
  assert.equal(influence.fall, window - rise);
  assert.ok(influence.rise + influence.fall <= window);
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
