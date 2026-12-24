import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { exerciseClock } from "./exerciseClock";

const SET = {
  count: 2, pause: 0.4, tempo: { eccentricDuration: 3, bottomPauseDuration: 1, concentricDuration: 2 },
} as const;

const laid = (clock: exerciseClock.IClock) => clock.phases.map(({ name, length }) => [name, length]);

describe("exerciseClock", () => {
  test("a movement that starts high lowers first, and each part keeps the seconds of its own name", () => {
    const clock = exerciseClock({ ...SET, lowers: "out" });
    assert.deepEqual(laid(clock), [
      ["eccentricStart1", 3], ["bottom1", 1], ["concentricStart1", 2], ["top1", 0.4],
      ["eccentricStart2", 3], ["bottom2", 1], ["concentricStart2", 2], ["top2", 0.4],
    ]);
    assert.equal(clock.decisive, "bottom2");
  });

  test("a movement that starts low lifts first and still lowers for the eccentric seconds", () => {
    const clock = exerciseClock({ ...SET, lowers: "back" });
    assert.deepEqual(laid(clock), [
      ["concentricStart1", 2], ["top1", 0.4], ["eccentricStart1", 3], ["bottom1", 1],
      ["concentricStart2", 2], ["top2", 0.4], ["eccentricStart2", 3], ["bottom2", 1],
    ]);
    assert.equal(clock.decisive, "top2");
  });

  test("steps lie around the two ways, and the ways into and out of the set around all of it", () => {
    const clock = exerciseClock({
      ...SET, count: 1, enter: 1, release: 0.6, lowers: "out",
      before: [{ name: "stepOut", length: 0.5 }], after: [{ name: "stepIn", length: 0.7 }],
    });
    assert.deepEqual(clock.phases.map(({ name }) => name), [
      "prepare", "entering", "stepOut1", "eccentricStart1", "bottom1", "concentricStart1", "stepIn1", "top1", "release", "leaving",
    ]);
    assert.equal(clock.first, "stepOut1");
    assert.equal(clock.closes, "release");
    assert.deepEqual(clock.repetitions[0], {
      n: 1, opens: "stepOut1", leave: "eccentricStart1", reached: "bottom1", turn: "concentricStart1", home: "top1", next: "release",
    });
  });

  test("a way passes its own instants without taking longer or changing the other way", () => {
    const clock = exerciseClock({
      ...SET, count: 1, lowers: "back",
      out: [{ name: "dipped", share: 0.25 }, { name: "driven", share: 0.75 }],
    });
    assert.deepEqual(laid(clock), [
      ["concentricStart1", { type: "part", of: 2, share: 0.25 }],
      ["dipped1", { type: "part", of: 2, share: 0.5 }],
      ["driven1", { type: "part", of: 2, share: 0.25 }],
      ["top1", 0.4], ["eccentricStart1", 3], ["bottom1", 1],
    ]);
  });

  test("a part with seconds of its own is added to the way it lies on", () => {
    const clock = exerciseClock({
      ...SET, count: 1, lowers: "back",
      out: [{ name: "caught", share: 0.5 }, { name: "racked", length: 1.5 }],
    });
    assert.deepEqual(laid(clock).slice(0, 3), [
      ["concentricStart1", { type: "part", of: 2, share: 0.5 }],
      ["caught1", { type: "part", of: 2, share: 0.5 }],
      ["racked1", 1.5],
    ]);
  });

  test("a set without pauses holds nowhere, and one repetition runs into the next", () => {
    const clock = exerciseClock({ ...SET, pause: 0, tempo: { ...SET.tempo, bottomPauseDuration: 0 }, lowers: "out" });
    assert.deepEqual(clock.held, { effort: false, rest: false });
    assert.deepEqual(clock.repetitions.map(({ next }) => next), ["eccentricStart2", "end"]);
  });
});
