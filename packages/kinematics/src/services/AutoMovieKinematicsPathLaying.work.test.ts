import { observeWork } from "@automovie/config";
import type { IAutoMovieFrameReference } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsPathLaying } from "./AutoMovieKinematicsPathLaying";

const world: IAutoMovieFrameReference = { type: "world" };
const still = { x: 0, y: 0, z: 0, w: 1 };
const end = (x: number, y: number, z: number): AutoMovieKinematicsPathLaying.IEnd =>
  ({ at: { position: { x, y, z }, rotation: still }, along: null, bend: null, rate: null });
const course = (
  value: AutoMovieKinematicsPathLaying.ICourse["course"],
  more: Partial<AutoMovieKinematicsPathLaying.ICourse> = {},
): AutoMovieKinematicsPathLaying.ICourse =>
  ({ type: "course", course: value, start: end(0, 0, 0), seconds: null, keys: null, surface: null, solid: null, heights: null, ...more });

/** Points on a zigzag of one metre a step. */
const zigzag = (count: number): AutoMovieKinematicsPathLaying.ICourse => course({
  type: "points", frame: world, in: world, attitude: { type: "free" },
  points: Array.from({ length: count }, (_, i) => ({ place: { x: i + 1, y: 0, z: i % 2 } })),
});

/** Lay a way with and without an observer and give what it charged. */
function charge(way: AutoMovieKinematicsPathLaying.IWay, told: readonly string[] = []): number {
  const { plain, observed, after, charged, live, stops } = observeWork((work) =>
    AutoMovieKinematicsPathLaying.lay({ way, tolerance: { distance: 1e-3, angle: 0.1, time: 1e-3 } }, work));
  assert.deepEqual(plain.success ? [] : plain.errors.map(({ kind }) => kind), told);
  assert.ok(plain.value);
  assert.deepEqual(observed, plain);
  assert.deepEqual(after, plain);
  assert.equal(live, 0);
  assert.deepEqual(stops.map(([stopped, held]) => [stopped, held]), stops.map(() => [true, 0]));
  return charged["operations"]!;
}

test("a way of twice as many points charges at most in proportion and keeps its answer", () => {
  const [one, two] = [charge(zigzag(16)), charge(zigzag(32))];
  // Its rows form a band, so nothing grows with the square of the points. The ends add a constant.
  assert.ok(two! > one! && two! <= 2.5 * one!, `${one} and ${two}`);
});

test("an observer changes neither a free end, a route nor a turned frame", () => {
  charge({ type: "free", from: end(0, 0, 0), to: end(0.7, 0.2, 0), seconds: null, leaves: { direction: { x: 0, y: 1, z: 0 }, distance: 0.05 }, arrives: null });
  charge(course({
    type: "route", frame: world, in: world, attitude: { type: "free" },
    pieces: [{ kind: "straight", length: 4 }, { kind: "turn", radius: 5, angle: 90 }],
  }));
  const points = [{ x: 1, y: 0, z: 0 }, { x: 2, y: 0, z: 1 }].map((place) => ({ place }));
  charge(course({
    type: "points", frame: world, in: world, points,
    attitude: {
      type: "keyed", keys: [{ at: { type: "instant", id: "turned" }, rotation: { x: 0, y: 1, z: 0, w: 0 } }],
    },
  }, { seconds: Float64Array.of(1, 2), keys: Float64Array.of(2) }));
});

test("the rest of a hanging deck joins the account of the way that crosses it", () => {
  const cross = (pieces: number): number => charge(course({
    type: "route", frame: world, in: world, attitude: { type: "free" }, pieces: [{ kind: "straight", length: 6 }],
  }, {
    start: { ...end(0, 0, 1), along: { x: 0, y: 0, z: 1 } },
    heights: {
      grounds: [], span: 0.4,
      decks: [{
        id: "bridge", width: 2, mass: 70,
        cord: {
          from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: 0, z: 8 }, lengths: new Array<number>(pieces).fill(8.4 / pieces),
          density: 4, stretch: null, bend: 0, gravity: { x: 0, y: -9.81, z: 0 }, loads: [],
        },
      }],
    },
    // Nothing bounds the deck between the places that were settled, which is always told.
  }), ["undecided"]);
  const [coarse, fine] = [cross(6), cross(12)];
  assert.ok(fine! > coarse!, `${coarse} and ${fine}`);
});
