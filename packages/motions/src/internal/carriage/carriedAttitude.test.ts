import type { IAutoMovieMotionHumanPhases } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { carriedAttitude } from "./carriedAttitude";

const UP = { out: 1, ahead: 1, fingers: { x: 0, y: 1, z: 0 }, palm: { x: 0, y: 0, z: 1 } } as const;

/** What a length comes to when no lead is longer than its whole. */
function seconds(length: IAutoMovieMotionHumanPhases.Length): number {
  if (typeof length === "number") return length;
  assert.ok(length.type === "split");
  const lead = seconds(length.lead);
  return length.take === "lead" ? lead : seconds(length.of) - lead;
}

test("the ways in and out and every moment are cut out of the whole, which stays as long as it was", () => {
  const { clock } = carriedAttitude(10, {
    settle: 0.5, release: 0.75,
    moments: [
      { name: "glance", after: 2, rise: 0.25, hold: 1, fall: 0.5 },
      { name: "sigh", after: 1, rise: 0.5, hold: 0.25, fall: 0.25 },
    ],
  });
  assert.deepEqual(clock.phases.map(({ name, length }) => [name, seconds(length)]), [
    ["prepare", 0.5], ["carried", 2],
    ["glance", 0.25], ["glanceHeld", 1], ["glanceLeave", 0.5], ["glanceEnd", 1],
    ["sigh", 0.5], ["sighHeld", 0.25], ["sighLeave", 0.25], ["sighEnd", 3],
    ["carriedEnd", 0.75],
  ]);
});

test("a hand kept by the carriage goes out for a moment and back, and a free one is let go after it", () => {
  const { operations } = carriedAttitude(10, {
    settle: 0.5, release: 0.5, hands: [{ side: "left", at: UP }],
    moments: [{
      name: "touch", after: 1, rise: 0.5, hold: 1, fall: 0.5,
      hands: [{ side: "left", at: { ...UP, up: 1 } }, { side: "right", at: UP }],
    }],
  });
  const arms = operations.flatMap((operation) => operation.type === "reachArm" ? [operation.props] : []);
  assert.deepEqual(arms.map(({ side, start, back, stages }) => [
    side, start, back, stages.map((stage) => ["start" in stage ? stage.start : "", "end" in stage ? stage.end : undefined]),
  ]), [
    ["left", undefined, "end", [["carried", "touch"], ["touchHeld", "touchLeave"], ["touchEnd", "carriedEnd"]]],
    ["right", "touch", "touchEnd", [["touchHeld", "touchLeave"]]],
  ]);
});

test("the swings of a moment last only while it stays, those of the carriage from its first to its last", () => {
  const angles = { rightIndexProximal: [20, 0, 0] } as const;
  const { operations } = carriedAttitude(10, {
    settle: 0.5, release: 0.5, swings: [{ angles, repeat: { count: 6 } }],
    moments: [{ name: "tap", after: 1, rise: 0.2, hold: 1, fall: 0.2, swings: [{ angles, repeat: { count: 3 } }] }],
  });
  assert.deepEqual(
    operations.flatMap((operation) => operation.type === "add"
      ? [[operation.props.start, operation.props.end, operation.props.repeat?.count]]
      : []),
    [["carried", "carriedEnd", 6], ["tapHeld", "tapLeave", 3]],
  );
});

test("the strokes of a moment fill its stay, and it leaves as they are over", () => {
  const { clock, operations } = carriedAttitude(10, {
    settle: 0.5, release: 0.5, hands: [{ side: "left", at: UP }],
    moments: [{
      name: "rub", after: 1, rise: 0.5, hold: 2, fall: 0.5, strokes: 4,
      hands: [{ side: "left", at: UP, to: { ...UP, up: 1 } }],
    }],
  });
  assert.deepEqual(clock.phases.map(({ name, length }) => [name, seconds(length)]), [
    ["prepare", 0.5], ["carried", 1], ["rub", 0.5], ["rubHeld", 2], ["rubHeldEnd", 0.5], ["rubEnd", 5], ["carriedEnd", 0.5],
  ]);
  assert.deepEqual(clock.names, { rubHeldEnd: "rubLeave" });
  const [arm] = operations.flatMap((operation) => operation.type === "reachArm" ? [operation.props] : []);
  assert.deepEqual(
    arm!.stages.flatMap((stage) => stage.type === "stroke" ? [[stage.start, stage.end, stage.count]] : []),
    [["rubHeld", "rubHeldEnd", 4]],
  );
});

test("the face of a moment lies over that of the carriage", () => {
  const calm = { name: "calm", bases: [], channels: { mouthClose: 0.2 } } as const;
  const { operations } = carriedAttitude(10, {
    settle: 0.5, release: 0.5, face: calm,
    moments: [{ name: "wince", after: 1, rise: 0.2, hold: 0.2, fall: 0.2, face: calm }],
  });
  assert.deepEqual(
    operations.flatMap((operation) => operation.type === "expression" ? [operation.props.priority] : []),
    ["base", undefined],
  );
});
