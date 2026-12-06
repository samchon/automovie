import type {
  AutoMovieMotionSampleSide,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineMotionSampling as Sampling } from "../index";

const repeat: Sampling.IPlaybackTime = {
  source: { start: 0, end: 2 },
  placement: { offset: 10, scale: 2 },
  parent: { start: 10, end: 18 },
  loop: "repeat",
};

describe("AutoMovieEngineMotionSampling.preparePlaybackTime", () => {
  test("assigns one-sided times and rates at repeat seams and window boundaries", () => {
    const bind = playback(repeat);
    checkPlayback(bind, [
      ["after", 14, 0, "after", 0.5],
      ["before", 14, 2, "before", 0.5],
      ["both", 14, 0, "after", undefined],
      ["both", 13, 1.5, "both", 0.5],
      ["before", 18, 2, "before", 0.5],
      ["after", 18, 2, "before", 0],
      ["both", 18, 2, "before", undefined],
      ["before", 10, 0, "after", 0],
      ["after", 10, 0, "after", 0.5],
      ["both", 10, 0, "after", undefined],
      ["before", Infinity, 2, "before", 0],
      ["after", -Infinity, 0, "after", 0],
    ]);
  });

  test("reflects mirror and negative-placement rates and sides", () => {
    checkPlayback(playback({ ...repeat, loop: "mirror" }), [
      ["after", 14, 2, "before", -0.5],
      ["before", 14, 2, "before", 0.5],
      ["both", 14, 2, "before", undefined],
      ["after", 15, 1.5, "before", -0.5],
    ]);
    checkPlayback(playback({ ...repeat, placement: { offset: 14, scale: -2 } }), [
      ["before", 14, 0, "after", -0.5],
      ["after", 14, 2, "before", -0.5],
      ["both", 14, 2, "before", undefined],
    ]);
  });

  test("folds negative local time and holds truncated and unlooped spans", () => {
    checkPlayback(playback({ ...repeat, parent: { start: 6, end: 17 } }), [
      ["both", 7, 0.5, "both", 0.5],
      ["both", 17, 1.5, "before", undefined],
      ["after", 18, 1.5, "before", 0],
    ]);
    checkPlayback(
      playback({ ...repeat, loop: "none", parent: { start: 8, end: 18 } }),
      [
        ["both", 9, 0, "after", 0],
        ["before", 10, 0, "after", 0],
        ["after", 10, 0, "after", 0.5],
        ["before", 14, 2, "before", 0.5],
        ["after", 14, 2, "before", 0],
        ["both", 14, 2, "before", undefined],
        ["both", 15, 2, "before", 0],
      ],
    );
  });

  test("holds point windows on the selected side and point sources on both sides", () => {
    const point: Sampling.IPlaybackTime = { ...repeat, parent: { start: 14, end: 14 } };
    checkPlayback(playback(point), [
      ["before", 13, 0, "after", 0],
      ["both", 14, 0, "after", 0],
      ["after", 15, 0, "after", 0],
    ]);
    checkPlayback(playback({ ...point, pointSide: "before" }), [
      ["after", 15, 2, "before", 0],
    ]);
    checkPlayback(playback({ ...point, loop: "mirror" }), [
      ["both", 14, 2, "before", 0],
    ]);
    checkPlayback(playback({ ...repeat, source: { start: 2, end: 2 }, loop: "none" }), [
      ["both", 14, 2, "both", 0],
      ["after", 20, 2, "both", 0],
    ]);
  });

  test("distinguishes adjacent seconds at a fractional seam and supports huge clocks", () => {
    checkPlayback(playback({
      source: { start: 0.15, end: 0.4 },
      placement: { offset: 0.1, scale: 0.2 },
      parent: { start: 0.13, end: 0.18000000000000002 },
      loop: "repeat",
    }), [
      ["both", 0.18000000000000002, 0.4, "before", undefined],
      ["both", 0.18, 0.4, "both", 5],
    ]);
    checkPlayback(playback({
      source: { start: -1e308, end: 1e308 },
      placement: { offset: 0, scale: 0.5 },
      parent: { start: -5e307, end: 5e307 },
      loop: "repeat",
    }), [
      ["both", 0, 0, "both", 2],
      ["both", 5e307, 1e308, "before", undefined],
    ]);
  });

  test("captures endpoints once for out-of-order reads", () => {
    let reads = 0;
    const source: IAutoMovieMotionInterval = {
      get start(): number { ++reads; return 0; },
      get end(): number { ++reads; return 2; },
    };
    const bind = playback({ ...repeat, source });
    assert.equal(reads, 2);
    checkPlayback(bind, [
      ["after", 16, 1, "after", 0.5],
      ["before", 14, 2, "before", 0.5],
      ["after", 16, 1, "after", 0.5],
    ]);
    assert.equal(reads, 2);
  });

  test("refuses reversed windows, zero scale and unresolvable repeats", () => {
    for (const [input, type] of [
      [{ ...repeat, parent: { start: 18, end: 10 } }, "interval"],
      [{ ...repeat, placement: { offset: 10, scale: 0 } }, "scale"],
      [{ ...repeat, source: { start: 0, end: 0 } }, "loop"],
      [{
        ...repeat,
        source: { start: 0, end: 1 },
        placement: { offset: 2 ** 53, scale: 1 },
      }, "loop"],
    ] as const) {
      const result = Sampling.preparePlaybackTime(input);
      assert.ok(!result.success);
      assert.equal(result.type, type);
    }
  });
});

describe("AutoMovieEngineMotionSampling", () => {
  test("includes the opening and excludes the end of a nonempty window", () => {
    const contains = Sampling.prepareContains(repeat.parent);
    assert.equal(contains(10), true);
    assert.equal(contains(18), false);
    assert.equal(Sampling.prepareContains({ start: 14, end: 14 })(14), false);
  });

  test("scales the inner placement offset even for a collapsed placement", () => {
    assert.deepEqual(
      Sampling.composeTimePlacement({ offset: 5, scale: -2 }, { offset: 3, scale: 0 }),
      { offset: -1, scale: -0 },
    );
  });

  test("repeats native pose keys at exact seams and at negative seconds", () => {
    const motion: IAutoMovieMotion = {
      id: "slide",
      skeleton: "root",
      loop: "repeat",
      duration: 2,
      keyframes: [0, 2].map((time): IAutoMovieKeyframe => ({
        time,
        easing: "linear",
        bezier: null,
        expression: null,
        pose: {
          skeleton: "root",
          joints: [],
          root: {
            translation: { x: time, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
        },
      })),
    };
    const read = Sampling.prepareSampleMotion(motion);
    for (const [second, x] of [[3, 1], [2, 0], [1.5, 1.5], [-0.5, 1.5]] as const)
      assert.equal(read(second).pose.root?.translation.x, x);
  });

  test("includes both window endpoints and coalesces rounded instants", () => {
    const sample = Sampling.prepareWindowSampleTimes;
    assert.deepEqual(sample(2, 3, 2), [2, 2.5, 3]);
    assert.deepEqual(sample(0, 1.25, 2), [0, 0.5, 1, 1.25]);
    assert.deepEqual(sample(0, 0, 24), [0]);
    const anchor = 2 ** 53;
    assert.deepEqual(sample(anchor, anchor + 2, 4), [anchor, anchor + 2]);
    const limit = 2 ** 1023;
    const edge = 1.5 * limit;
    assert.deepEqual(sample(-edge, edge, 2 ** -1022), [
      -edge, -limit, -limit / 2, 0, limit / 2, limit, edge,
    ]);
  });

  test("refuses backward windows and zero rates for nonempty windows", () => {
    assert.throws(() => Sampling.prepareWindowSampleTimes(3, 2, 24), RangeError);
    assert.throws(() => Sampling.prepareWindowSampleTimes(2, 3, 0), RangeError);
  });

  test("reads built-in easings and switches step only at the last instant", () => {
    for (const [easing, ratio, expected] of [
      ["linear", -2, 0],
      ["linear", 0.5, 0.5],
      ["linear", 2, 1],
      ["easeIn", 0.5, 0.25],
      ["easeOut", 0.5, 0.75],
      ["easeInOut", 0.25, 0.125],
      ["easeInOut", 0.75, 0.875],
      ["step", 0.99, 0],
      ["step", 1, 1],
      ["cubicBezier", 0.25, 0.25],
    ] as const)
      assert.equal(Sampling.prepareEase(easing)(ratio), expected);
  });

  test("inverts the cubic Bezier time including at a stationary abscissa", () => {
    const read = Sampling.prepareCubicBezierEasing([0, 0, 1, 0]);
    assert.equal(read(0), 0);
    assert.equal(read(2), 1);
    assert.ok(Math.abs(read(0.5) - 1 / 8) <= 1e-6);
    // The mirrored ordinates read the complement at the same abscissa.
    assert.ok(Math.abs(Sampling.prepareCubicBezierEasing([0, 1, 1, 1])(0.5) - 7 / 8) <= 1e-6);
    const flatTime = Sampling.prepareCubicBezierEasing([1, 0, 0, 1]);
    // Parameter 3/4 gives time 9/16 and output 27/32.
    assert.ok(Math.abs(flatTime(9 / 16) - 27 / 32) <= 1e-3);
  });
});

type Side = AutoMovieMotionSampleSide;

function playback(input: Sampling.IPlaybackTime): Sampling.IBindPlaybackSide {
  const result = Sampling.preparePlaybackTime(input);
  assert.ok(result.success);
  return result.value;
}

function checkPlayback(
  bind: Sampling.IBindPlaybackSide,
  cases: readonly (readonly [Side, number, number, Side, number | undefined])[],
): void {
  const readers = { before: bind("before"), after: bind("after"), both: bind("both") };
  for (const [side, second, time, sourceSide, rate] of cases) {
    const result = readers[side](second);
    assert.equal(result.side, sourceSide, `source side at ${second} from ${side}`);
    assert.ok(Math.abs(result.time - time) <= 1e-12, `source time at ${second} from ${side}`);
    assert.equal(result.rate, rate, `source rate at ${second} from ${side}`);
  }
}
