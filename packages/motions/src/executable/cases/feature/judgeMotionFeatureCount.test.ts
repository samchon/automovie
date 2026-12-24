import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import { judgeMotionFeatureCount } from "./judgeMotionFeatureCount";

/** A film of points whose paths are given as formulas of the second. */
function film(paths: Record<string, (time: number) => IAutoMovieVector3>, end: number): judgeMotionFeatureCount.IFilm {
  const at = (point: IMotionFeaturePoint) => paths[(point as IMotionFeaturePoint.IJoint).bone]!;
  return {
    interval: { start: 0, end },
    instant: (instant: IMotionFeatureCase.Instant) => Number(instant),
    place: (point, along) => (time) => {
      const { x, y, z } = at(point)(time);
      return x * along.x + y * along.y + z * along.z;
    },
    gap: (a, b, on) => (time) => {
      const [p, q] = [at(a)(time), at(b)(time)];
      return on === "surface" ? Math.abs(p.y - q.y) : Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
    },
  };
}

const HAND: IMotionFeaturePoint = { type: "joint", bone: "leftHand" };
const HIPS: IMotionFeaturePoint = { type: "joint", bone: "hips" };
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const REST = (): IAutoMovieVector3 => ({ x: 0, y: 0, z: 0 });
const during = { type: "between", from: "0", to: "2" } as const;

test("touches count how often the hand comes down, not where it starts or rests", () => {
  // The hand lies on the hips at 0 s, 0.5 s, 1 s, 1.5 s and 2 s.
  const pats = film({ leftHand: (t) => ({ x: 0, y: 0.05 * Math.abs(Math.sin(2 * Math.PI * t)), z: 0 }), hips: REST }, 2);
  const promise = { type: "touches", a: HAND, b: HIPS, during } as const;
  assert.equal(judgeMotionFeatureCount("", { ...promise, count: 4 }, pats).passed, true);
  assert.equal(judgeMotionFeatureCount("", { ...promise, count: 3 }, pats).passed, false);
  const rests = film({ leftHand: REST, hips: REST }, 2);
  assert.equal(judgeMotionFeatureCount("", { ...promise, count: 1 }, rests).passed, false);
  // A stroke along the surface is off it by nothing.
  const strokes = film({ leftHand: (t) => ({ x: t, y: 0, z: 0 }), hips: REST }, 2);
  assert.equal(judgeMotionFeatureCount("", { ...promise, count: 0, on: "surface" }, strokes).passed, true);
});

test("circles count the turns of a point round the middle of its own path", () => {
  const orbit = (turns: number) => film({
    leftHand: (t) => ({ x: 5 + Math.cos(Math.PI * turns * t), y: t, z: Math.sin(Math.PI * turns * t) }), hips: REST,
  }, 2);
  const promise = { type: "circles", point: HAND, along: UP, count: 2, during } as const;
  assert.equal(judgeMotionFeatureCount("", promise, orbit(2)).passed, true);
  assert.equal(judgeMotionFeatureCount("", promise, orbit(-2)).passed, true);
  assert.equal(judgeMotionFeatureCount("", promise, orbit(3)).passed, false);
  // To and fro is no circle.
  const nods = film({ leftHand: (t) => ({ x: Math.sin(2 * Math.PI * t), y: 0, z: 0 }), hips: REST }, 2);
  assert.equal(judgeMotionFeatureCount("", promise, nods).passed, false);
  assert.equal(judgeMotionFeatureCount("", { ...promise, count: 0 }, nods).passed, true);
  // A slim round is still a round.
  const slim = film({ leftHand: (t) => ({ x: Math.sin(2 * Math.PI * t), y: 0, z: 0.1 * Math.cos(2 * Math.PI * t) }), hips: REST }, 2);
  assert.equal(judgeMotionFeatureCount("", promise, slim).passed, true);
});

test("an extreme is a turn at its instant, not a place on the way", () => {
  const bounce = film({ leftHand: (t) => ({ x: 0, y: 0.05 * Math.cos(2 * Math.PI * t), z: 0 }), hips: REST }, 2);
  const promise = { type: "extreme", point: HAND, along: UP } as const;
  assert.equal(judgeMotionFeatureCount("", { ...promise, which: "lowest", instants: ["0.5", "1.5"] }, bounce).passed, true);
  assert.equal(judgeMotionFeatureCount("", { ...promise, which: "highest", instants: ["0.5"] }, bounce).passed, false);
  assert.equal(judgeMotionFeatureCount("", { ...promise, which: "either", instants: ["0.5", "1"] }, bounce).passed, true);
  assert.equal(judgeMotionFeatureCount("", { ...promise, which: "lowest", instants: ["0.75"] }, bounce).passed, false);
  assert.equal(judgeMotionFeatureCount("", { ...promise, which: "lowest", instants: ["0.5"] },
    film({ leftHand: REST, hips: REST }, 2)).passed, false);
});

test("swings count the ways back from the farthest place, not a tremble or a hand that stays out", () => {
  const wave = film({ leftHand: (t) => ({ x: 0, y: 0.05 * Math.sin(2 * Math.PI * t), z: 0 }), hips: REST }, 2);
  const promise = { type: "swings", point: HAND, along: UP, during } as const;
  assert.equal(judgeMotionFeatureCount("", { ...promise, count: 2 }, wave).passed, true);
  assert.equal(judgeMotionFeatureCount("", { ...promise, count: 1 }, wave).passed, false);
  assert.equal(judgeMotionFeatureCount("", { ...promise, count: 0, least: 0.2 }, wave).passed, true);
  const stays = film({ leftHand: (t) => ({ x: 0, y: Math.min(t, 1), z: 0 }), hips: REST }, 2);
  assert.equal(judgeMotionFeatureCount("", { ...promise, count: 0 }, stays).passed, true);
});

test("the greatest speed of the whole film falls inside the span", () => {
  // The hand creeps for a second, then runs for half a second.
  const strike = film({ leftHand: (t) => ({ x: 0.1 * t + 2 * Math.max(0, Math.min(0.5, t - 1)), y: 0, z: 0 }), hips: REST }, 2);
  const promise = { type: "fastest", point: HAND } as const;
  assert.equal(judgeMotionFeatureCount("", { ...promise, during: { type: "between", from: "1", to: "1.5" } }, strike).passed, true);
  assert.equal(judgeMotionFeatureCount("", { ...promise, during: { type: "between", from: "0", to: "1" } }, strike).passed, false);
  assert.equal(judgeMotionFeatureCount("", { ...promise, point: HIPS, during }, strike).passed, false);
  // It runs at 2.1 m/s.
  assert.equal(judgeMotionFeatureCount("", { ...promise, during, maximum: 2.2 }, strike).passed, true);
  assert.equal(judgeMotionFeatureCount("", { ...promise, during, maximum: 2 }, strike).passed, false);
});

test("landings fall on their instants and nowhere else", () => {
  // The hand steps ahead for half a second before 1 s and before 2 s.
  const steps = film({
    leftHand: (t) => ({ x: Math.max(0, Math.min(0.5, t - 0.5)) + Math.max(0, t - 1.5), y: 0, z: 0 }), hips: REST,
  }, 2.5);
  const span = { type: "between", from: "0", to: "1.4" } as const;
  const promise = { type: "lands", points: [HAND], during: span } as const;
  assert.equal(judgeMotionFeatureCount("", { ...promise, instants: ["1"] }, steps).passed, true);
  assert.equal(judgeMotionFeatureCount("", { ...promise, instants: ["0.8"] }, steps).passed, false);
  assert.equal(judgeMotionFeatureCount("", { ...promise, instants: ["1", "1.01"] }, steps).passed, false);
  assert.equal(judgeMotionFeatureCount("", { ...promise, points: [HIPS], instants: ["1"] }, steps).passed, false);
});
