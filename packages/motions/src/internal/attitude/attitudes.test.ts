import assert from "node:assert/strict";
import { test } from "vitest";

import { attitudes } from "./attitudes";

const UP = { out: 1, ahead: 1, fingers: { x: 0, y: 1, z: 0 }, palm: { x: 0, y: 0, z: 1 } } as const;
const CALM = { name: "calm", bases: [], channels: { mouthClose: 0.2 } } as const;

test("each attitude comes over the seconds in which the one before goes", () => {
  const { clock, operations } = attitudes([
    { name: "one", approach: 0.3, hold: 1, angles: { head: [5, 0, 0] } },
    { name: "two", approach: 0.4, hold: 2, angles: { chest: [5, 0, 0] } },
  ], 0.6);
  assert.deepEqual(clock.phases.map(({ name, length }) => [name, length]), [
    ["prepare", 0.3], ["one", 1], ["oneLeave", 0.4], ["two", 2], ["twoLeave", 0.6],
  ]);
  const windows = operations.flatMap((operation) => operation.type === "add" ? [operation.props] : []);
  assert.deepEqual(windows.map(({ start, end, rise, fall }) => ({ start, end, rise, fall })), [
    { start: "start", end: "two", rise: { start: "start", end: "one" }, fall: { start: "oneLeave", end: "two" } },
    { start: "oneLeave", end: "end", rise: { start: "oneLeave", end: "two" }, fall: { start: "twoLeave", end: "end" } },
  ]);
});

test("a hand stays up while attitudes name it and is back when the first one without it is reached", () => {
  const { operations } = attitudes([
    { name: "one", approach: 0.3, hold: 1, hands: [{ side: "left", at: UP }] },
    { name: "two", approach: 0.3, hold: 1, hands: [{ side: "left", at: { ...UP, up: 1 } }, { side: "right", at: UP }] },
    { name: "three", approach: 0.3, hold: 1 },
    { name: "four", approach: 0.3, hold: 1, hands: [{ side: "right", at: UP }] },
  ], 0.5);
  const arms = operations.flatMap((operation) => operation.type === "reachArm" ? [operation.props] : []);
  assert.deepEqual(arms.map(({ side, start, back, stages }) => [
    side, start, back, stages.map((stage) => ["start" in stage ? stage.start : "", "end" in stage ? stage.end : undefined]),
  ]), [
    ["left", undefined, "three", [["one", "oneLeave"], ["two", "twoLeave"]]],
    ["right", "oneLeave", "three", [["two", "twoLeave"]]],
    ["right", "threeLeave", "end", [["four", "fourLeave"]]],
  ]);
});

test("one face runs through all attitudes and is still where an attitude states none", () => {
  const { operations } = attitudes([
    { name: "one", approach: 0.3, hold: 1, face: CALM },
    { name: "two", approach: 0.3, hold: 1 },
  ], 0.5);
  const faces = operations.flatMap((operation) => operation.type === "expression" ? [operation.props.face] : []);
  assert.equal(faces.length, 1);
  const [face] = faces;
  assert.ok(face?.type === "keys");
  assert.deepEqual(face.keys.map(({ time, target, weight }) => [time, target.channels, weight]), [
    ["start", {}, 0], ["one", CALM.channels, 1], ["oneLeave", CALM.channels, 1],
    ["two", {}, 1], ["twoLeave", {}, 1], ["end", {}, 0],
  ]);
});
