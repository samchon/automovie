import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { handPhrase } from "./handPhrase";

const place = (x: number): IAutoMovieMotionFrameTarget => ({
  type: "world", transform: { position: { x, y: 1, z: 0.4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
});

/** The stages of the one arm a phrase moves. */
function stages(phrase: handPhrase.IPhrase) {
  const arm = phrase.operations.find((operation) => operation.type === "reachArm");
  assert.ok(arm !== undefined && arm.type === "reachArm");
  return arm.props.stages;
}

test("beats join in the air and the hands go home only after the last one", () => {
  const phrase = handPhrase({
    beats: [
      { name: "offer", hands: [{ side: "right", at: place(-0.3) }], approach: 0.4 },
      { name: "sweep", hands: [{ side: "right", at: place(-0.6) }], approach: 0.2, hold: 0.3 },
    ],
    retract: 0.5,
  });
  assert.deepEqual(phrase.clock.phases.map(({ name, length }) => [name, length]), [
    ["prepare", 0.4], ["offer", 0.2], ["sweep", 0.3], ["sweepLeave", 0.5],
  ]);
  assert.deepEqual(stages(phrase).map((stage) => ["start" in stage ? stage.start : "", "end" in stage ? stage.end : undefined]), [
    // The hand leaves the first beat as it comes, and stays at the second to its end.
    ["offer", undefined], ["sweep", "sweepLeave"],
  ]);
});

test("a hand a beat leaves out stays where it was until its next one", () => {
  const phrase = handPhrase({
    beats: [
      { name: "first", hands: [{ side: "left", at: place(0.3) }], approach: 0.4 },
      { name: "nod", hands: [], approach: 0.6 },
      { name: "last", hands: [{ side: "left", at: place(0.5) }], approach: 0.2 },
    ],
  });
  assert.deepEqual(stages(phrase).map((stage) => ["start" in stage ? stage.start : "", "end" in stage ? stage.end : undefined]), [
    ["first", "nod"], ["last", undefined],
  ]);
});

test("strokes take their count of cycles, end at a name of their own and come before the hold", () => {
  const phrase = handPhrase({
    beats: [{
      name: "wave", hands: [{ side: "right", at: place(-0.3), to: place(-0.5), events: "out" }],
      approach: 0.4, repeat: { count: 3, cycle: 0.5 }, hold: 0.2,
    }],
  });
  assert.deepEqual(phrase.clock.phases.map(({ name }) => name), ["prepare", "wave", "waveEnd", "waveLeave"]);
  assert.deepEqual(phrase.clock.phases[1]!.length, { type: "paced", amount: 3, pace: { amount: 1, seconds: 0.5 } });
  const stroke = stages(phrase).find((stage) => stage.type === "stroke");
  assert.ok(stroke !== undefined && stroke.type === "stroke");
  assert.deepEqual([stroke.start, stroke.end, stroke.count, stroke.events], ["wave", "waveEnd", 3, "out"]);
});

test("a stretched arm brings its wrist to the end of its line, and any other place takes the shown surface", () => {
  const attitude = { fingers: { x: 0, y: 1, z: 0 }, palm: { x: 0, y: 0, z: 1 } };
  const phrase = handPhrase({
    beats: [
      { name: "up", approach: 0.4, hands: [{
        side: "left", surface: "fist", at: { ...attitude, from: { reach: { out: 0, up: 80, stretch: 1 } } },
      }] },
      { name: "down", approach: 0.4, hands: [{ side: "left", surface: "fist", at: { ...attitude, ahead: 0.5 } }] },
    ],
  });
  assert.deepEqual(stages(phrase).map((stage) => stage.type === "goal" ? stage.goal.effector : undefined), [
    { type: "hand", side: "left", surface: "wrist" }, { type: "hand", side: "left", surface: "fist" },
  ]);
});

test("a way without a stated time lasts as long as the longest way of a hand", () => {
  const [prepare] = handPhrase({
    beats: [{ name: "show", hands: [{ side: "left", at: place(0.3) }, { side: "right", at: place(-0.3) }] }],
  }).clock.phases;
  const { length } = prepare!;
  assert.ok(typeof length === "object" && length.type === "longest");
  assert.equal(length.of.length, 2);
});
