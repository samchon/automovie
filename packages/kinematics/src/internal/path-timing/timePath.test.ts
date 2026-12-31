import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import { cutCurve } from "../curve-writing/cutCurve";
import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { composeWay } from "../path-playing/composeWay";
import { joinCurves } from "../staged-motion/joinCurves";
import { acceptStaged } from "../test/acceptStaged";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { slopeOnWay } from "../way-playing/slopeOnWay";
import { lawRun } from "./lawRun";
import { timingTracks } from "./timingTracks";

for (const [duration, speed, vertical] of [[2.75, 0.24, false], [1.5, -0.6, true], [2, 0.25, false]] as const)
  test(`an even path reaches the stated cut at ${duration} seconds without a rest`, (): void => {
    const velocity = vertical ? { x: 0, y: speed, z: 0 } : { x: 0, y: 0, z: speed };
    const curve = lineCurve("place", 0, 1, [0, 0, 0], [0, velocity.y * duration, velocity.z * duration]);
    const rate: number = slopeOnWay(curve, 0, velocity);
    const time = (seconds: number | null) => AutoMovieKinematicsPathTiming.time({
      along: [{ curve, speed: null, acceleration: null, braking: null, jerk: null, limit: null }],
      pace: { type: "even", ramp: 0 }, duration: seconds, start: rate, end: rate,
      marks: [], rests: [], tolerance: 0.001,
    });
    const free = acceptStaged(time(null));
    assert.equal(free.duration, free.least);
    assert.equal(free.duration, free.most);
    const stated = acceptStaged(time(duration));
    const cuts = [duration, free.duration * (1 - Number.EPSILON), free.duration * (1 + Number.EPSILON)]
      .map((asked) => {
        const { duration: actual, progress } = acceptStaged(time(asked));
        const slope: number = evaluateStagedCurve(progress, asked, 1)[0]!;
        return { asked, actual, end: progress.times.at(-1), slope };
      });
    const detail: string = JSON.stringify({ rate, free: free.duration, cuts });
    for (const seconds of [duration / 2, duration * 2]) {
      const missed = time(seconds);
      assert.ok(!missed.success);
      assert.equal(missed.errors[0]?.kind, "missed");
      assert.equal(missed.value?.duration, seconds, detail);
    }
    // A different final second would give a following placement an interval of its own.
    assert.equal(stated.duration, duration, detail);
    assert.equal(stated.progress.times.at(-1), duration);
    assert.equal(stated.least, free.least);
    assert.equal(stated.most, free.most);
    for (const part of [0, 0.5, 1]) {
      const at: number = duration * part;
      const value: number = evaluateStagedCurve(stated.progress, at, 0)[0]!;
      const slope: number = evaluateStagedCurve(stated.progress, at, 1)[0]!;
      assert.ok(Math.abs(value - part) <= Number.EPSILON);
      assert.ok(Math.abs(duration * slope - 1) <= Number.EPSILON);
    }
    for (const { asked, actual, end, slope } of cuts) {
      assert.equal(actual, asked, detail);
      assert.equal(end, asked, detail);
      assert.ok(slope > 0, detail);
    }
  });

test("an even way keeps its left speed through composition and a following placement", (): void => {
  const observed = ([[2.75, 0.24, 2], [1.5, -0.6, 1], [2, 0.25, 2]] as const)
    .map(([duration, speed, axis]) => {
      const end: number[] = [0, 0, 0];
      end[axis] = speed * duration;
      const curve = lineCurve("place", 0, 1, [0, 0, 0], end);
      const rate: number = slopeOnWay(curve, 0, { x: 0, y: axis === 1 ? speed : 0, z: axis === 2 ? speed : 0 });
      const { progress } = acceptStaged(AutoMovieKinematicsPathTiming.time({
        along: [{ curve, speed: null, acceleration: null, braking: null, jerk: null, limit: null }],
        pace: { type: "even", ramp: 0 }, duration, start: rate, end: rate,
        marks: [], rests: [], tolerance: 0.001,
      }));
      const composed = composeWay(curve, progress, 0, 0.001);
      assert.ok(typeof composed !== "number");
      const during = { start: 0, end: duration };
      const after = { start: duration, end: duration + 1 };
      const cut = cutCurve(composed.curve, during.start, during.end);
      const joined = joinCurves([
        { curve: cut, interval: during },
        { curve: standCurve("place", end, after), interval: after },
      ]);
      const read = (second: number, side: "left" | "right") => {
        const values = new Float64Array(3);
        const rates = new Float64Array(3);
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(joined, second, side, values, rates);
        return { place: values[axis]!, speed: rates[axis]! };
      };
      return {
        speed, duration, end: end[axis]!,
        ends: [progress, composed.curve, cut].map((part) => part.times.at(-1)),
        joined: Array.from(joined.times),
        before: read(duration * (1 - Number.EPSILON), "left"),
        left: read(duration, "left"),
        right: read(duration, "right"),
      };
    });
  const detail: string = JSON.stringify(observed);
  for (const { speed, duration, end, ends, before, left, right } of observed) {
    assert.equal(right.speed, 0, detail);
    assert.ok(Math.abs(left.place - end) <= Number.EPSILON, detail);
    assert.equal(left.place, right.place, detail);
    for (const actual of [before.speed, left.speed])
      assert.ok(Math.abs(actual - speed) <= Number.EPSILON, detail);
    assert.deepEqual(ends, [duration, duration, duration], detail);
  }
});

test("timingTracks omits quartic squaredSlopes work on unconstrained nonscalar tracks and preserves constrained controls", (): void => {
  const base = lineCurve("place", 0, 1, [0, 0, 0], [2, 0, 0]);
  let unconstrainedReads: number = 0;
  let constrainedReads: number = 0;
  const unconstrainedCurve = {
    ...base,
    get coefficients() {
      ++unconstrainedReads;
      return base.coefficients;
    },
  };
  const constrainedCurve = {
    ...base,
    get coefficients() {
      ++constrainedReads;
      return base.coefficients;
    },
  };
  const tracks = timingTracks({
    along: [
      { curve: constrainedCurve, speed: 2, acceleration: 4, braking: null, jerk: null, limit: null },
      { curve: unconstrainedCurve, speed: null, acceleration: null, braking: null, jerk: null, limit: null },
    ],
    pace: { type: "even", ramp: 0.2 },
  });
  assert.equal(tracks.length, 1);
  assert.equal(tracks[0]!.index, 0);
  assert.equal(unconstrainedReads, 0, "unconstrained nonscalar track must not compute squaredSlopes");
  assert.ok(constrainedReads > 0, "constrained nonscalar positive control must compute squaredSlopes");
  assert.ok(tracks[0]!.squares.length > 0);
  const timed = acceptStaged(AutoMovieKinematicsPathTiming.time({
    along: [
      { curve: base, speed: 2, acceleration: 4, braking: null, jerk: null, limit: null },
      { curve: base, speed: null, acceleration: null, braking: null, jerk: null, limit: null },
    ],
    pace: { type: "even", ramp: 0.2 },
    duration: null,
    start: 0,
    end: 0,
    marks: [],
    rests: [],
    tolerance: 0.001,
  }));
  assert.ok(timed.duration > 0);
});

test("lawRun draws each candidate duration once without re-drawing inside draw(duration) (#8649)", (): void => {
  const curve = lineCurve("place", 0, 1, [0, 0, 0], [2, 0, 0]);
  const along = [{ curve, speed: 2, acceleration: 4, braking: null, jerk: null, limit: null }];
  const tracks = timingTracks({ along, pace: { type: "even", ramp: 0 } });
  const drawnDurations: number[] = [];
  const run = acceptStaged(lawRun(
    along,
    tracks,
    {
      least: 0.5,
      most: 4,
      steady: 1,
      scales: false,
      draw: (duration: number) => {
        drawnDurations.push(duration);
        return {
          times: [0, duration],
          coefficients: [0, 1 / duration, 0, 0],
        };
      },
      refuse: () => ({ success: false, value: null, errors: [] }),
    },
    1e-4,
  ));
  drawnDurations.length = 0;
  // Calling draw(duration) with duration > least (where known === false) must invoke law.draw exactly ONCE, not twice.
  const out = acceptStaged(run.draw(run.least + 0.5));
  assert.equal(out.times.at(-1), run.least + 0.5);
  assert.equal(drawnDurations.length, 1, `expected 1 law.draw call for candidate duration, got ${drawnDurations.length}`);
});
