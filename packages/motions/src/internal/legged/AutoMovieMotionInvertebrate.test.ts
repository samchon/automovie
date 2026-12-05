import { AutoMovieEngineMotionPath } from "@automovie/engine";
import type { IAutoMovieMotionCycle } from "@automovie/interface";
import { AutoMovieMotionInvertebrate } from "@automovie/motions";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

const pairs: AutoMovieMotionInvertebrate.ITetrapod["pairs"] = [
  { left: "l1", right: "r1" },
  { left: "l2", right: "r2" },
  { left: "l3", right: "r3" },
  { left: "l4", right: "r4" },
];
const clock: AutoMovieMotionInvertebrate.IStride = {
  start: 2,
  end: 3.25,
  frequency: 2,
};
const tripod: AutoMovieMotionInvertebrate.ITripod = {
  ...clock,
  pairs: [pairs[0], pairs[1], pairs[2]],
};

describe("AutoMovieMotionInvertebrate stride presets", () => {
  test("gives insects and spiders their alternating support groups in pair order", () => {
    const cases = [
      {
        result: AutoMovieMotionInvertebrate.insectTripod(tripod),
        atZero: ["l1", "r2", "l3"],
        order: ["l1", "r1", "l2", "r2", "l3", "r3"],
      },
      {
        result: AutoMovieMotionInvertebrate.spiderTetrapod({ ...clock, pairs }),
        atZero: ["r1", "l2", "r3", "l4"],
        order: ["l1", "r1", "l2", "r2", "l3", "r3", "l4", "r4"],
      },
    ];
    for (const { result, atZero, order } of cases) {
      assert.ok(result.success, !result.success ? result.fix : undefined);
      const expected: readonly IAutoMovieMotionCycle.IFootfall[] = order.map(
        (effector) => ({
          effector,
          touchdown: atZero.includes(effector) ? 0 : 0.5,
          duty: 0.5,
        }),
      );
      assert.equal(result.value.name, "stride");
      assert.deepEqual(result.value.footfalls(2), expected);
    }
  });

  test("holds the stride outside its window and inverts the last possible cue", () => {
    const result = AutoMovieMotionInvertebrate.insectTripod(tripod);
    assert.ok(result.success, !result.success ? result.fix : undefined);
    const stride: IAutoMovieMotionCycle.IPlanned = result.value;
    assert.deepEqual([stride.turns(1), stride.turns(4)], [0, 2.5]);
    assert.deepEqual([stride.period(1), stride.period(4)], [Infinity, Infinity]);
    assert.equal(stride.phase(4), 0.5);
    assert.equal(stride.count(4), 2);
    assert.equal(stride.when(0.5), 2.25);
    assert.equal(stride.period(2.25), 0.5);
    assert.equal(stride.when(2.5), 3.25);
    assert.equal(stride.when(3), Infinity);
  });

  test("refuses a zero stride frequency and a window with no duration", () => {
    assert.throws(
      () => AutoMovieMotionInvertebrate.insectTripod({ ...tripod, frequency: 0 }),
      /frequency/,
    );
    assert.throws(
      () =>
        AutoMovieMotionInvertebrate.insectTripod({
          ...tripod,
          end: clock.start,
        }),
      /end .* start/,
    );
  });
});

function prepareTravel(
  head: AutoMovieMotionInvertebrate.IMyriapodTravel["head"],
): AutoMovieMotionInvertebrate.IMyriapodTravel {
  const path = AutoMovieEngineMotionPath.prepare({
    points: [
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0, z: 1 },
    ],
    join: "straight",
  });
  assert.ok(path.success, !path.success ? path.fix : undefined);
  return {
    path: path.value,
    head,
    segments: [
      { link: "head", length: 0.125, pairs: [] },
      { link: "front", length: 0.125, pairs: [pairs[0]] },
      { link: "rear", length: 0.125, pairs: [pairs[1]] },
    ],
    stride: { start: 2, end: 4, frequency: 4, duty: 0.75, lag: 0.875 },
  };
}

describe("AutoMovieMotionInvertebrate.myriapodTravel", () => {
  test("flattens centipede and millipede pairs without sampling head travel", () => {
    let headReads: number = 0;
    const travel = prepareTravel((time) => {
      ++headReads;
      return 0.5 + (time - 2) / 8;
    });
    const millipede: AutoMovieMotionInvertebrate.IMyriapodTravel = {
      ...travel,
      segments: [
        { link: "head", length: 0.125, pairs: [] },
        { link: "front", length: 0.125, pairs: [pairs[0], pairs[1]] },
        { link: "rear", length: 0.125, pairs: [pairs[2], pairs[3]] },
      ],
      stride: { ...travel.stride, lag: 0.125, opposition: 0 },
    };
    const cases = [
      {
        props: travel,
        expected: [["l1", 0.875], ["r1", 0.375], ["l2", 0], ["r2", 0.5]],
      },
      {
        props: millipede,
        expected: [
          ["l1", 0.375],
          ["r1", 0.375],
          ["l2", 0.25],
          ["r2", 0.25],
          ["l3", 0.125],
          ["r3", 0.125],
          ["l4", 0],
          ["r4", 0],
        ],
      },
    ] as const;
    for (const { props, expected } of cases) {
      const before: number = headReads;
      const result = AutoMovieMotionInvertebrate.myriapodTravel(props);
      assert.ok(result.success, !result.success ? result.fix : undefined);
      const { body, stride } = result.value;
      const feet: readonly IAutoMovieMotionCycle.IFootfall[] = stride.footfalls(3);
      assert.deepEqual(
        feet.map(({ effector, touchdown }) => [effector, touchdown]),
        expected,
      );
      assert.ok(feet.every((foot) => foot.duty === 0.75));
      assert.equal(stride.when(4), 3);
      assert.equal(headReads, before);

      const frames = body.at(3);
      assert.equal(frames.length, 3);
      // The head reader supplies 5/8 m along the straight path at 3 s.
      const { x, y, z } = frames[0]!.position;
      assert.ok(Math.hypot(x, y, z - 0.625) <= 1e-12);
      body.at(2);
      assert.deepEqual(body.at(3), frames);
    }
  });

  test("reports the chain span and the gait duty on their respective refusals", () => {
    const travel = prepareTravel(() => 0.5);
    const short = AutoMovieMotionInvertebrate.myriapodTravel({
      ...travel,
      segments: [{ link: "long", length: 1.125, pairs: [] }],
    });
    assert.ok(!short.success);
    assert.deepEqual([short.type, short.axis], ["length", "path"]);
    assert.ok(short.feasible?.type === "range");
    assert.equal(short.feasible.minimum, 1.125);

    const duty = AutoMovieMotionInvertebrate.myriapodTravel({
      ...travel,
      stride: { ...travel.stride, duty: 0 },
    });
    assert.ok(!duty.success);
    assert.deepEqual([duty.type, duty.axis], ["duty", "duty"]);
  });
});

describe("AutoMovieMotionInvertebrate.insectWings", () => {
  const stroke: AutoMovieMotionInvertebrate.IWings = {
    mass: 0.0003,
    span: 0.05,
    area: 0.001,
    frequency: 40,
    amplitude: 60,
    mode: "flap",
  };

  test("uses elevation for a flap, sweep for a hover and neither for a glide", () => {
    const cases = [
      { mode: "flap", elevation: 30, sweep: 0, turns: 1.5 },
      { mode: "hover", elevation: 0, sweep: 30, turns: 1.5 },
      { mode: "glide", elevation: 0, sweep: 0, turns: 0 },
      { mode: "flapGlide", elevation: 30, sweep: 0, turns: 1.5 },
    ] as const;
    for (const { mode, elevation, sweep, turns } of cases) {
      const result = AutoMovieMotionInvertebrate.insectWings({
        ...stroke,
        mode,
      });
      assert.ok(result.success, !result.success ? result.fix : undefined);
      const read = result.value;
      assert.equal(read.frequency, mode === "glide" ? 0 : 40);
      for (const time of [-1, 0]) {
        const first = read.at(time);
        assert.ok(Math.abs(first.elevation - elevation) <= 1e-12);
        assert.ok(Math.abs(first.sweep - sweep) <= 1e-12);
      }
      // A 40 Hz beat reaches the opposite extreme at 1/80 s.
      const opposite = read.at(0.0125);
      assert.ok(Math.abs(opposite.elevation + elevation) <= 1e-12);
      assert.ok(Math.abs(opposite.sweep + sweep) <= 1e-12);
      assert.ok(Math.abs(read.turns(0.0375) - turns) <= 1e-12);
    }
  });

  test("holds the positive flap-glide extreme through the unpowered interval", () => {
    const result = AutoMovieMotionInvertebrate.insectWings({
      ...stroke,
      mode: "flapGlide",
      duty: 0.5,
    });
    assert.ok(result.success, !result.success ? result.fix : undefined);
    assert.ok(Math.abs(result.value.at(0.0375).elevation - 30) <= 1e-12);
    assert.ok(Math.abs(result.value.turns(0.0375) - 1) <= 1e-12);
  });

  test("refuses zero frequency for an active stroke", () => {
    const result = AutoMovieMotionInvertebrate.insectWings({
      ...stroke,
      frequency: 0,
    });
    assert.ok(!result.success);
    assert.deepEqual([result.type, result.axis], ["frequency", "frequency"]);
  });
});

describe("AutoMovieMotionInvertebrate.wormUndulation", () => {
  const wave: AutoMovieMotionInvertebrate.IWormUndulation = {
    links: [0.00015, 0.00015, 0.00015],
    wavelength: 0.0009,
    frequency: 2,
    winding: 32,
    phase: 0.625,
  };

  test("reverses the lateral bend half a turn later with the head fixed", () => {
    const result = AutoMovieMotionInvertebrate.wormUndulation(wave);
    assert.ok(result.success, !result.success ? result.fix : undefined);
    const waveAt = result.value.at;
    const first = waveAt(0);
    const opposite = waveAt(0.25);
    assert.deepEqual([first.length, opposite.length], [3, 3]);
    assert.deepEqual(first[0]!.position, { x: 0, y: 0, z: 0 });
    assert.deepEqual(opposite[0]!.position, first[0]!.position);
    assert.ok(
      [...first, ...opposite].every(
        ({ position }) => Math.abs(position.y) <= 1e-12,
      ),
    );
    assert.ok(first[1]!.position.x > 1e-6);
    assert.ok(opposite[1]!.position.x < -1e-6);
    assert.deepEqual(waveAt(0), first);
  });

  test("admits zero winding for a straight body and refuses negative winding", () => {
    const flat = AutoMovieMotionInvertebrate.wormUndulation({
      ...wave,
      winding: 0,
    });
    assert.ok(flat.success, !flat.success ? flat.fix : undefined);
    const endpoint = flat.value.at(0.125)[2]!.position;
    assert.ok(Math.hypot(endpoint.x, endpoint.y, endpoint.z + 0.0003) <= 1e-12);

    const refused = AutoMovieMotionInvertebrate.wormUndulation({
      ...wave,
      winding: -0.001,
    });
    assert.ok(!refused.success);
    assert.deepEqual([refused.type, refused.axis], ["amplitude", "winding"]);
    assert.ok(refused.feasible?.type === "range");
    assert.equal(refused.feasible.minimum, 0);
  });
});
