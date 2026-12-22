import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame, IAutoMovieVector3 as Vector } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IScoreClock } from "./IScoreClock";
import type { IScoreHand } from "./IScoreHand";
import { prepareScoreWay } from "./prepareScoreWay";
import { scoreStations } from "./scoreStations";

const level = Q.identity();

function key(site: string, digit: IScoreClock.IContact["digit"], clock: readonly [number, number, number, number],
  strum?: IScoreClock.IContact["strum"]): IScoreClock.IContact {
  const [touch, down, lift, rest] = clock;
  return { index: 0, side: "right", digit, site, travel: 0, touch, down, lift, rest, strum };
}

const hand: IScoreHand = { joints: [], out: level, tips: new Map([
  ["indexTip", { x: -0.1, y: 0, z: 0.01 }], ["middleTip", { x: -0.1, y: 0, z: -0.01 }],
]) };

function play(contacts: readonly IScoreClock.IContact[], sites: Readonly<Record<string, Vector>>) {
  const way = prepareScoreWay(scoreStations(contacts), hand, level,
    ({ site }): Frame => ({ position: sites[site]!, rotation: level }));
  return { way, tip(digit: IScoreClock.IContact["digit"], second: number): Vector {
    const { frame } = way(second);
    return V.add(frame.position, Q.rotateVector(frame.rotation, hand.tips.get(digit)!));
  } };
}

test("two fingers lie on the line of their keys with their middles together, and one finger leaves the turn open", () => {
  const { way, tip } = play([
    key("low", "indexTip", [0.1, 0.2, 0.4, 0.5]), key("high", "middleTip", [0.1, 0.2, 0.4, 0.5]),
    key("far", "indexTip", [0.9, 1, 1.2, 1.3]),
  ], { low: V.create(0, 1, 0), high: V.create(0.04, 1, 0), far: V.create(0.2, 1, 0) });
  // The tips are 20 mm apart and the keys 40 mm, so each tip is 10 mm inside of its key.
  for (const second of [0.1, 0.3, 0.5]) {
    assert.ok(vclose(tip("indexTip", second), { x: 0.01, y: 1, z: 0 }, 1e-12));
    assert.ok(vclose(tip("middleTip", second), { x: 0.03, y: 1, z: 0 }, 1e-12));
    assert.equal(way(second).loose, 0);
  }
  assert.ok(vclose(tip("indexTip", 1), { x: 0.2, y: 1, z: 0 }, 1e-12));
  assert.equal(way(1).loose, 1);
  // Halfway in time a movement from rest to rest is halfway along its line.
  assert.ok(nclose(way(0.7).loose, 0.5, 1e-12));
  assert.ok(vclose(way(0.7).frame.position,
    V.scale(V.add(way(0.5).frame.position, way(0.9).frame.position), 0.5), 1e-12));
});

test("the hand moves on under two held keys from the touch of the later one to its stop", () => {
  const first = key("low", "indexTip", [0.1, 0.2, 0.5, 0.6]);
  const second = key("high", "middleTip", [0.4, 0.5, 0.8, 0.9]);
  assert.deepEqual(scoreStations([first, second]), [
    { keys: [first], lift: 0, through: false, from: 0.1, to: 0.4 },
    { keys: [first, second], lift: 0, through: false, from: 0.5, to: 0.9 },
  ]);
});

test("a strum starts and ends clear of the strings and crosses each of them without a stop", () => {
  const strum = { start: 0.7, end: 1.05 };
  const { tip } = play([
    key("third", "indexTip", [0.8, 0.8, 0.8, 0.8], strum), key("second", "indexTip", [0.86, 0.86, 0.86, 0.86], strum),
  ], { third: V.create(0, 0, 0), second: V.create(0, 0, 0.01) });
  // 5 mm of a visible place and 10 mm of a dent in the skin.
  for (const [second, y, z] of [[0.7, 0.015, 0], [0.8, 0, 0], [0.86, 0, 0.01], [1.05, 0.015, 0.01]] as const)
    assert.ok(vclose(tip("indexTip", second), { x: 0, y, z }, 1e-12));
  // At a string the velocity is that of the chord between its neighbours, on both sides.
  const step: number = 1e-6;
  for (const side of [-1, 1]) {
    const velocity = V.scale(V.subtract(tip("indexTip", 0.8 + side * step), tip("indexTip", 0.8)), side / step);
    // The difference quotient is off by half a step times the acceleration, which stays below 100 m/s2.
    assert.ok(vclose(velocity, { x: 0, y: -0.015 / 0.16, z: 0.01 / 0.16 }, 1e-4));
  }
});
