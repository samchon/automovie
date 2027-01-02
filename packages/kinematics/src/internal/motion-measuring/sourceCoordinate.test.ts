import { nclose } from "@automovie/config";
import type { IAutoMovieStagedCurve, IAutoMovieStagedMotion } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { findWorst } from "../condition-judging/findWorst";
import { judgeLeaves } from "../condition-judging/judgeLeaves";
import { judgeSource } from "../condition-judging/judgeSource";
import { measureFaults } from "../least-work/measureFaults";
import { searchFaults } from "../least-work/searchFaults";
import { sizeRow } from "../least-work/sizeRow";
import { weighRows } from "../least-work/weighRows";
import { answerSources } from "../staging-reporting/answerSources";
import { compareCoordinate } from "../staging-reporting/compareCoordinate";
import { acceptStaged } from "../test/acceptStaged";
import { drawChain } from "../test/drawChain";
import { playSquat } from "../test/playSquat";
import { playStated } from "../test/playStated";
import { atMoment } from "../test/trial/atMoment";
import { spanOf } from "../test/trial/spanOf";
import type { IMeasureSource } from "./IMeasureSource";
import { boundNumber } from "./boundNumber";
import { prepareCubicPassages } from "./prepareCubicPassages";
import { sampleMeasure } from "./sampleMeasure";
import { sourceCubics } from "./sourceCubics";
import { sourceCoordinate } from "./sourceCoordinate";
import { spanMeasure } from "./spanMeasure";

/** One resolved hinge with an independently placed polynomial clock. */
function hinge(start: number, duration: number, count: number = 1, rise: number = 0): IAutoMovieStagedMotion {
  const { motion } = playStated({
    end: duration, statements: [],
    bodies: [{
      id: "hinge", fixed: true, rig: drawChain("arm", [{ length: 1 }]),
      values: { "joint-1.turn": [1, -2, 1, 0] },
    }],
  });
  const interval = { start, end: start + duration * count };
  const index: number = motion.bodies[0]!.coordinates[0]!;
  return {
    ...motion, interval,
    orders: motion.orders.map((order) => ({ ...order, interval })),
    bodies: motion.bodies.map((body) => ({
      ...body, exists: [interval],
      placements: body.placements.map((placement) => ({ ...placement, interval })),
    })),
    curves: motion.curves.map((curve, i) => i !== index ? curve : {
      ...curve, times: Float64Array.of(start, start + duration),
      ...(count > 1 ? { repeats: { count, rise: Float64Array.of(rise) } } : {}),
    }),
  };
}

const axis = { body: 0, coordinates: Int32Array.of(0), shares: null };

test("curve interval witnesses retain a rate difference smaller than a rounded coefficient", () => {
  const motion = hinge(0, 2);
  const index: number = motion.bodies[0]!.coordinates[0]!;
  const accelerated = {
    ...motion,
    curves: motion.curves.map((curve, i) => i !== index ? curve : {
      ...curve, coefficients: Float64Array.of(0, 0, 0, 1 + Number.EPSILON),
    }),
  };
  const source = sourceCoordinate(accelerated, axis, motion.interval, 1, "deg/s");
  const speed: number = 3 + 4 * Number.EPSILON;
  const least = {
    cuts: [],
    from: (second: number): Float64Array =>
      Float64Array.of(speed * second * second, 2 * speed * second, speed, 0),
  };
  for (const every of [false, true]) {
    const [span] = spanMeasure(source, motion.interval, "right", {
      least, most: null, tolerance: 0,
    }, 0, 0, every);
    assert.equal(span!.keeps, null);
    assert.deepEqual(span!.local?.signs, [0, -1, -1]);
    assert.equal(span!.worst, undefined);
  }
});

test("curve interval witnesses separate an exact sign from an overflowing report magnitude", () => {
  const size: number = Number.MAX_VALUE;
  const source = sourceCubics("m", [], 0, () => Float64Array.of(size, 0, 0, 0), () => size);
  const interval = { start: 0, end: 1 };
  const bound = boundNumber(-size);
  for (const low of [true, false]) {
    const question = { least: low ? bound : null, most: low ? null : bound, tolerance: 1 };
    const parts = spanMeasure(source, interval, "right", question, 0, 0, true);
    assert.equal(parts.length, 1);
    const part = parts[0]!;
    assert.equal(part.keeps, low ? true : null);
    assert.equal(part.worst, undefined);
    if (!low) {
      assert.deepEqual(part.local?.signs, [1, 1, 1]);
      const [answer] = answerSources(null, [{ source, question, resolution: 0.25 }], false, interval, "right", 0.001, true);
      assert.ok(answer?.outcome.type === "undecided");
      assert.equal(answer.worst, null);
      assert.equal(answer.outcome.witness?.measured, undefined);
    }
  }
});

test("curve interval witnesses never infer a readable violation from two roots in one local gap", () => {
  const curve = Float64Array.of(1, -6, 9, 0);
  const source = sourceCubics("m", [], 0, (second) => {
    const position: number = 3 * second - 1;
    return second === 0 ? curve : Float64Array.of(position * position, 6 * position, 9, 0);
  }, (second) => {
    const position: number = 3 * second - 1;
    return position * position;
  });
  const question = { least: boundNumber(Number.MIN_VALUE), most: null, tolerance: 0 };
  const parts = spanMeasure(source, { start: 0, end: 2 }, "right", question, 0, 0, true);
  assert.deepEqual(parts.map((one) => one.keeps), [true, null, true]);
  const middle = parts[1]!;
  assert.equal(middle.local?.crossings[0]!.count, 2);
  assert.equal(middle.interval.start, 1 / 3);
  assert.equal(middle.interval.end, 1 / 3 + Number.EPSILON / 4);
  assert.equal(middle.worst, undefined);
  assert.equal(middle.local?.extreme, undefined);
});

test("curve interval witnesses retain a local minimum between adjacent absolute seconds", () => {
  for (const start of [0, 9_007_199_254_740_992]) {
    const motion: IAutoMovieStagedMotion = hinge(start, 2);
    const { interval } = motion;
    const source = sourceCoordinate(motion, axis, interval, 0, "deg");
    const question = { least: boundNumber(0.25), most: null, tolerance: 0 };
    const parts = spanMeasure(source, interval, "right", question, 0, 0, true);
    const range = source.enclose(start, interval.end, null);
    assert.ok(range.type === "range" && range.first === 1 && range.last === 1 && range.least === 0);
    // The normalized judge needs a positive tolerance. Its lower threshold is still 1/4.
    const answers = answerSources(null, [{
      source, question: { ...question, least: boundNumber(0.375), tolerance: 0.125 }, resolution: 0,
    }], false, interval, "right", 0.001, true);
    if (start === 0) {
      assert.deepEqual(parts.map((part) => part.keeps), [true, false, true]);
      assert.ok(parts.every((part, index) => nclose(part.interval.start, [0, 0.5, 1.5][index]!, 0)));
      assert.deepEqual(answers.map((answer) => answer.outcome.type), ["met", "nearest", "met"]);
      assert.equal(answers[1]!.worst, 1);
    } else {
      assert.deepEqual(parts.map((part) => part.keeps), [null]);
      const local = parts[0]!.local!;
      assert.equal(local.start, start);
      assert.equal(local.duration, 2);
      assert.deepEqual(local.signs, [1, 1, 1]);
      assert.deepEqual(local.crossings.map((one) => [one.count, one.after]), [[1, -1], [1, 1]]);
      for (const [index, crossing] of local.crossings.entries())
        assert.ok(nclose(crossing.start, index + 0.5, 0) && nclose(crossing.end, index + 0.5, 0));
      assert.equal(local.extreme?.[0], 1);
      assert.equal(local.extreme?.[1], -0.25);
      assert.equal(local.extreme?.[2], 0);
      assert.equal(answers.length, 1);
      const answer = answers[0]!;
      assert.equal(answer.worst, null);
      assert.ok(answer.outcome.type === "undecided" && answer.outcome.termination === "stalled");
      assert.deepEqual(answer.outcome.witness?.interval, interval);
      assert.equal(answer.outcome.witness?.measured, 0.375);
      assert.equal(answer.outcome.local?.extreme?.[2], 0);
      assert.deepEqual(answer.outcome.local?.crossings, local.crossings);
    }
  }
});

test("curve interval witnesses keep the earlier readable extremum when the clock rounds a tie upward", () => {
  const start: number = 9_007_199_254_740_992;
  const staged = hinge(start, 8);
  const index: number = staged.bodies[0]!.coordinates[0]!;
  const motion: IAutoMovieStagedMotion = {
    ...staged,
    curves: staged.curves.map((curve, i) => i !== index ? curve : {
      ...curve, coefficients: Float64Array.of(9, -6, 1, 0),
    }),
  };
  // The minimum at offset three is not readable. Both adjacent instants
  // attain one, while the endpoints attain nine and twenty-five.
  const source = sourceCoordinate(motion, axis, motion.interval, 0, "deg");
  const answers = answerSources(null, [{
    source, question: { least: boundNumber(4.125), most: null, tolerance: 0.125 }, resolution: 0,
  }], false, motion.interval, "right", 0.001, true);
  const missed = answers.filter(({ outcome }) => outcome.type === "nearest");
  assert.equal(missed.length, 1);
  assert.equal(missed[0]!.worst, start + 2);
  const outcome = missed[0]!.outcome;
  assert.ok(outcome.type === "nearest" && outcome.remains.value === 3.125);
});

test("curve interval witnesses use one isolation per polynomial, level and clipped duration", () => {
  const motion = hinge(0, 2, 3);
  const original = sourceCoordinate(motion, axis, motion.interval, 0, "deg");
  const outputReader = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion }));
  let evaluations: number = 0;
  const roots = new Set<object>();
  const turns = new Set<object>();
  const source: IMeasureSource = {
    ...original,
    enclose(...args) {
      ++evaluations;
      return original.enclose(...args);
    },
    passes: (...args) => {
      ++evaluations;
      const result = original.passes!(...args);
      assert.ok(result);
      roots.add(result.roots);
      turns.add(result.turns());
      return result;
    },
  };
  const read = (level: number, start: number = 0, end: number = 6) =>
    spanMeasure(source, { start, end }, "right", {
      least: boundNumber(0.375), most: null, tolerance: 0.375 - level,
    }, 0, 0, true);
  const first = read(0.25);
  assert.deepEqual(first.filter((one) => !one.keeps).map((one) => one.worst), [1, 3, 5]);
  assert.deepEqual([roots.size, turns.size], [1, 1]);
  for (const fps of [30, 60]) {
    const before: number = evaluations;
    assert.ok(before > 0);
    const samples = outputReader.batch(Array.from({ length: 2 * fps + 1 }, (_, frame) => ({
      second: (2 * fps - frame) / fps, side: frame === 0 ? "left" as const : "right" as const,
    })));
    let output: number = 0;
    for (const { second, bodies } of samples) {
      const value = source.read(second, second === 2 ? "left" : "right");
      assert.ok(value.type === "range" && Math.abs(value.first - (second - 1) * (second - 1)) <= Number.EPSILON);
      const body = bodies[0]!;
      assert.ok(body.type === "present" && body.values[0] === value.first);
      ++output;
    }
    let observed: number = 0;
    const drawn = sampleMeasure((second, side) => {
      ++observed;
      return source.read(second, side);
    }, 0, 2, null);
    assert.ok(drawn.type === "range" && drawn.by === "samples" && drawn.least === 0);
    // A unit lever places the centre a quarter metre outside its support at the turn.
    const balance: number[] = [];
    const checked = searchFaults({
      parts: [{ start: 0, end: 2, still: false }],
      side: "right",
      read(second, side) {
        balance.push(second);
        const amount = source.read(second, side);
        assert.ok(amount.type === "range");
        return weighRows(second, [sizeRow("", "m", amount.first - 0.25, [0, Infinity], 0.001)]);
      },
    });
    assert.equal(evaluations, before);
    assert.deepEqual([output, observed, balance.length], [2 * fps + 1, 61, 61]);
    assert.equal(checked.faults.length, 1);
    assert.equal(checked.faults[0]!.worst, 1);
    assert.equal(checked.faults[0]!.remains.value, -0.25);
    assert.equal(balance[0], 0);
    assert.equal(balance[30], 1);
    assert.equal(balance[60], 2);
    assert.deepEqual(read(0.25), first);
    assert.deepEqual([roots.size, turns.size], [1, 1]);
  }
  assert.equal(read(0.0625)[1]!.interval.start, 0.75);
  assert.deepEqual([roots.size, turns.size], [2, 1]);
  assert.equal(read(0.25, 0, 1).at(-1)!.worst, 1);
  assert.equal(roots.size, 3);
  assert.deepEqual(read(0.25), first);
  assert.equal(roots.size, 3);
});

test("curve interval witnesses reuse equal periods only after asking whether the body exists", () => {
  const played = hinge(0, 2, 3);
  const motion: IAutoMovieStagedMotion = {
    ...played,
    bodies: played.bodies.map((body) => ({
      ...body, exists: [{ start: 0, end: 2 }, { start: 2, end: 2 }, { start: 4, end: 6 }],
    })),
  };
  const source = sourceCoordinate(motion, axis, motion.interval, 0, "deg");
  const level = Float64Array.of(0.375, 0, 0, 0);
  const first = source.passes!(0, 2, level, -0.125);
  assert.ok(first);
  assert.equal(source.read(2, "right").type, "range");
  assert.equal(source.passes!(2, 4, level, -0.125), null);
  assert.equal(source.passes!(4, 6, level, -0.125), first);
  const answers = answerSources(null, [{
    source, question: { least: boundNumber(0.375), most: null, tolerance: 0.125 }, resolution: 0,
  }], false, motion.interval, "right", 0.001, true);
  assert.deepEqual(answers.map(({ outcome }) => outcome.type),
    ["met", "nearest", "met", "untested", "met", "nearest", "met"]);
  assert.deepEqual(answers.filter(({ outcome }) => outcome.type === "nearest").map(({ worst }) => worst), [1, 5]);
  assert.deepEqual(answers[3]!.interval, { start: 2, end: 4 });
  assert.equal(answers[3]!.worst, null);
});

test("curve interval witnesses prepare once across equal requests and isolate each changed input", () => {
  let preparations: number = 0;
  let curve: Float64Array = Float64Array.of(1, -2, 1, 0);
  const passages = prepareCubicPassages(() => curve, (value, bound) => {
    ++preparations;
    return value.map((one, index) => one - bound[index]!);
  });
  const origin: Float64Array = new Float64Array(4);
  const query = (end: number = 2, level: number = 0.25) => {
    const answer = passages(0, end, origin, level);
    assert.ok(answer);
    return answer;
  };
  const first = query();
  assert.equal(first.roots.interior[0]!.start, 0.5);
  assert.equal(first.turns()[0]!.start, 1);
  assert.equal(query(), first);
  assert.equal(preparations, 1);
  const changed = query(2, 0.0625);
  assert.equal(changed.roots.interior[0]!.start, 0.75);
  assert.equal(first.turns(), changed.turns());
  assert.equal(preparations, 2);
  assert.equal(query(1).roots.interior.length, 1);
  assert.equal(preparations, 3);
  origin[0] = -0;
  assert.notEqual(query(), first);
  origin[0] = 0;
  curve = Float64Array.of(2, -2, 1, 0);
  assert.equal(query().roots.interior.length, 0);
  curve = Float64Array.of(1, -2, 1, 0);
  assert.equal(query(), first);
  assert.equal(preparations, 5);
  origin[0] = Number.MIN_VALUE;
  const gap = query(2, 0);
  assert.deepEqual(gap.roots.interior.map((root) => root.after), [-1, 1]);
  assert.equal(first.turns(), gap.turns());
  origin[0] = 0;
  assert.equal(query(2, 0).roots.interior.length, 1);
  assert.equal(preparations, 7);
  assert.equal(query(), first);
  origin[1] = 1;
  const moving = query();
  assert.notEqual(moving.turns(), first.turns());
  assert.equal(moving.turns()[0]!.start, 1.5);
  assert.equal(preparations, 8);
  origin[1] = 0;
  assert.equal(query(), first);
  assert.equal(preparations, 8);
});

test("curve interval witnesses keep a hidden hit open under either polarity and either bound", () => {
  const motion = hinge(9_007_199_254_740_992, 2);
  const { interval } = motion;
  const source = sourceCoordinate(motion, axis, interval, 0, "deg");
  for (const holds of [true, false]) {
    const tolerance: number = holds ? 0.125 : -0.125;
    const bounds = holds
      ? { least: boundNumber(-1), most: boundNumber(0.125) }
      : { least: boundNumber(0.125), most: boundNumber(2) };
    const leaf = judgeSource({
      source, question: { ...bounds, tolerance }, resolution: 0.03125,
      measure: 0, cost: 0, follows: false, side: "right", time: 0.001,
    });
    const answer = judgeLeaves({
      predicate: { type: "within", measure: 0, bounds, holds, tolerance: 0.125, stated: {} },
      interval, leaves: [leaf], time: 0.001, first: true,
    });
    assert.equal(answer.first, null);
    assert.equal(answer.windows.length, 1);
    const window = answer.windows[0]!;
    assert.equal(window.worst, null);
    assert.ok(window.outcome.type === "undecided");
    assert.equal(window.outcome.local?.side, holds ? "most" : "least");
    assert.equal(window.outcome.local?.extreme?.[2], 0);
    assert.equal(window.outcome.local?.crossings.length, 2);
  }
});

test("curve interval witnesses keep two different affine bounds inside one clock gap", () => {
  const motion = hinge(9_007_199_254_740_992, 2);
  const { interval } = motion;
  const source = sourceCoordinate(motion, axis, interval, 1, "deg/s");
  const bounds = { least: boundNumber(-0.375), most: boundNumber(0.375) };
  // The rate 2t - 2 lies in the tolerated band between 3/4 and 5/4.
  // Neither boundary is a readable absolute second. The gap is short
  // enough to settle an ordinary transition beside a false interval.
  const leaf = judgeSource({
    source, question: { ...bounds, tolerance: 0.125 }, resolution: 0.03125,
    measure: 0, cost: 0, follows: false, side: "right", time: 2,
  });
  const answer = judgeLeaves({
    predicate: { type: "within", measure: 0, bounds, holds: true, tolerance: 0.125, stated: {} },
    interval, leaves: [leaf], time: 2, first: true,
  });
  assert.equal(answer.first, null);
  assert.equal(answer.windows.length, 1);
  const only = answer.windows[0]!;
  assert.equal(only.worst, null);
  assert.ok(only.outcome.type === "undecided");
  const local = only.outcome.local;
  assert.ok(local);
  assert.deepEqual(local.signs, [-1, -1, 1]);
  const expected: number = local.side === "least" ? 0.75 : 1.25;
  assert.deepEqual(local.crossings, [{ start: expected, end: expected, count: 1, after: 1 }]);
  assert.equal(local.extreme, undefined);
});

test("curve interval witnesses report the first isolated touch between two failing spans", () => {
  const motion = hinge(0, 2);
  const { interval } = motion;
  const source = sourceCoordinate(motion, axis, interval, 0, "deg");
  const bounds = { least: null, most: boundNumber(-0.125) };
  const leaf = judgeSource({
    source, question: { ...bounds, tolerance: 0.125 }, resolution: 0.03125,
    measure: 0, cost: 0, follows: false, side: "right", time: 0.001,
  });
  const judgement = judgeLeaves({
    predicate: { type: "within", measure: 0, bounds, holds: true, tolerance: 0.125, stated: {} },
    interval, leaves: [leaf], time: 0.001, first: true,
  });
  assert.equal(judgement.first, 1);
  const event = judgement.windows.at(-1)!;
  assert.equal(event.interval.start, 1);
  assert.equal(event.interval.end, 1);
  assert.equal(event.outcome.type, "met");
});

test("curve interval witnesses read the requested rate at an isolated terminal hit", () => {
  const motion = hinge(0, 2, 2);
  const interval = { start: 0, end: 2 };
  const source = sourceCoordinate(motion, axis, interval, 1, "deg/s");
  const bounds = { least: boundNumber(2.125), most: null };
  for (const side of ["left", "right"] as const) {
    const leaf = judgeSource({
      source, question: { ...bounds, tolerance: 0.125 }, resolution: 0.03125,
      measure: 0, cost: 0, follows: false, side, time: 0.001,
    });
    const answer = judgeLeaves({
      predicate: { type: "within", measure: 0, bounds, holds: true, tolerance: 0.125, stated: {} },
      interval, leaves: [leaf], time: 0.001, first: true,
    });
    assert.equal(answer.first, side === "left" ? 2 : null);
    if (side === "left") {
      const hit = answer.windows.at(-1)!;
      assert.deepEqual(hit.interval, { start: 2, end: 2 });
      assert.equal(hit.outcome.type, "met");
      assert.equal(hit.worst, 2);
    } else assert.ok(answer.windows.every((window) => window.outcome.type !== "met"));
  }
});

test("curve interval witnesses ask a skipped conjunct only at the isolated touch", () => {
  const motion = hinge(0, 2);
  const { interval } = motion;
  const position = sourceCoordinate(motion, axis, interval, 0, "deg");
  const rate = sourceCoordinate(motion, axis, interval, 1, "deg/s");
  for (const level of [0, 1]) {
    const bounds = [
      { least: null, most: boundNumber(-0.125) },
      { least: boundNumber(level), most: null },
    ];
    const reads: number[] = [];
    let ranges: number = 0;
    const watched: IMeasureSource = {
      ...rate,
      read(second, side) {
        reads.push(second);
        return rate.read(second, side);
      },
      enclose(...args) {
        ++ranges;
        return rate.enclose(...args);
      },
    };
    const answer = judgeLeaves({
      predicate: {
        type: "all",
        of: bounds.map((pair, measure) => ({
          type: "within", measure, bounds: pair, stated: {}, tolerance: 0.125, holds: true,
        })),
      },
      leaves: [position, watched].map((source, measure) => judgeSource({
        source, question: { ...bounds[measure]!, tolerance: 0.125 }, resolution: 0.03125,
        measure, cost: measure, follows: false, side: "right", time: 0.001,
      })),
      interval, time: 0.001, first: true,
    });
    assert.equal(answer.first, level === 0 ? 1 : null);
    assert.equal(ranges, 0);
    assert.ok(reads.length > 0 && reads.every((second) => second === 1));
  }
});

test("curve interval witnesses admit a true first endpoint even before an unrepresentable miss", () => {
  const motion = hinge(9_007_199_254_740_992, 2);
  const { interval } = motion;
  const source = sourceCoordinate(motion, axis, interval, 0, "deg");
  const bounds = { least: boundNumber(0.375), most: null };
  const leaf = judgeSource({
    source, question: { ...bounds, tolerance: 0.125 }, resolution: 0.03125,
    measure: 0, cost: 0, follows: false, side: "right", time: 0.001,
  });
  const answer = judgeLeaves({
    predicate: { type: "within", measure: 0, bounds, holds: true, tolerance: 0.125, stated: {} },
    interval, leaves: [leaf], time: 0.001, first: true,
  });
  assert.equal(answer.first, interval.start);
  assert.equal(answer.windows.length, 1);
  assert.equal(answer.windows[0]!.outcome.type, "met");
  assert.equal(answer.windows[0]!.interval.end, interval.start);
});

test("curve interval witnesses keep a short undecided gap beside a miss unless another alternative settles it", () => {
  const motion = hinge(9_007_199_254_740_992, 2, 2, 2);
  const { interval } = motion;
  const source = sourceCoordinate(motion, axis, interval, 0, "deg");
  const ask = (level: number) => ({
    source, resolution: 0.03125,
    question: { least: null, most: boundNumber(level), tolerance: 0.125 },
  });
  const first = ask(0.125);
  const hidden = answerSources(null, [first], true, interval, "right", 2, true);
  assert.deepEqual(hidden.map(({ outcome }) => outcome.type), ["undecided", "nearest"]);
  assert.equal(hidden[0]!.interval.end, interval.start + 2);
  assert.equal(hidden[0]!.worst, null);
  assert.equal(hidden[1]!.worst, interval.start + 2);
  for (const alternatives of [[first, ask(3)], [ask(3), first]]) {
    const result = answerSources(null, alternatives, true, interval, "right", 2, true);
    assert.equal(result.length, 1);
    const only = result[0]!;
    assert.deepEqual(only.interval, interval);
    assert.ok(only.outcome.type === "met" && only.outcome.by === "proof");
  }
});

test("curve interval witnesses retain the first tied event and both partial periods after a phase shift", () => {
  for (const phase of [0, 0.25, 0]) {
    const motion = hinge(phase, 2, 3);
    const interval = { start: 0.75, end: 5.375 };
    const source = sourceCoordinate(motion, axis, interval, 0, "deg");
    const question = { least: boundNumber(0.375), most: null, tolerance: 0.125 };
    const parts = spanMeasure(source, interval, "right", question, 0, 0, true);
    assert.equal(parts[0]!.interval.start, interval.start);
    assert.equal(parts.at(-1)!.interval.end, interval.end);
    const outside = parts.filter((part) => !part.keeps);
    assert.equal(outside.length, 3);
    for (const [index, part] of outside.entries())
      assert.ok(part.worst !== undefined && nclose(part.worst, 1 + phase + 2 * index, 0));
    const missed = answerSources(null, [{
      source, question: { ...question, least: boundNumber(2) }, resolution: 0.03125,
    }], false, interval, "right", 0.001, true);
    assert.equal(missed.length, 1);
    assert.equal(missed[0]!.worst, 1 + phase);
  }
});

test("curve interval witnesses reverse a cubic clock with its physical rates on a clipped domain", () => {
  const staged = hinge(0, 2);
  const index: number = staged.bodies[0]!.coordinates[0]!;
  const interval = { start: 0.5, end: 1.5 };
  for (const reverse of [false, true]) {
    // The same path at t and 2 - t. Its first rate changes sign and its
    // second rate keeps its sign. Both clocks reach the unit value at 1 s.
    const motion: IAutoMovieStagedMotion = {
      ...staged,
      curves: staged.curves.map((curve, i) => i !== index ? curve : {
        ...curve, coefficients: reverse
          ? Float64Array.of(8, -12, 6, -1)
          : Float64Array.of(0, 0, 0, 1),
      }),
    };
    for (const [order, level, unit] of [[0, 1, "deg"], [1, 3, "deg/s"], [2, 6, "deg/s2"]] as const) {
      const source = sourceCoordinate(motion, axis, interval, order, unit);
      const question = reverse && order === 1
        ? { least: null, most: boundNumber(-level), tolerance: 0 }
        : { least: boundNumber(level), most: null, tolerance: 0 };
      const parts = spanMeasure(source, interval, "right", question, 0, 0, true);
      assert.deepEqual(parts.map(({ keeps }) => keeps), reverse ? [true, false] : [false, true]);
      assert.equal(parts[0]!.interval.end, 1);
      assert.equal(parts[1]!.interval.start, 1);
      assert.equal(parts[reverse ? 1 : 0]!.worst, reverse ? 1.5 : 0.5);
    }
  }
});

test("curve interval witnesses distinguish a phase edit, a sided rate jump and constant equality", () => {
  for (const rise of [0, 1]) {
    const motion = hinge(0, 2, 2, rise);
    const position = sourceCoordinate(motion, axis, motion.interval, 0, "deg");
    const rate = sourceCoordinate(motion, axis, motion.interval, 1, "deg/s");
    const acceleration = sourceCoordinate(motion, axis, motion.interval, 2, "deg/s2");
    const compare = (source: IMeasureSource, least: number) => spanMeasure(source, motion.interval, "right", {
      least: boundNumber(least), most: null, tolerance: 0,
    }, 0, 0, true);
    assert.deepEqual(compare(position, 0.25).filter((part) => !part.keeps).map((part) => part.worst),
      rise === 0 ? [1, 3] : [1]);
    assert.deepEqual(compare(acceleration, 2).map((part) => part.keeps), [true, true]);
    assert.deepEqual(compare(rate, 0).map((part) => part.keeps), [false, true, false, true]);
    for (const side of ["left", "right"] as const) {
      const [event] = spanMeasure(rate, { start: 2, end: 2 }, side, null, 0, 0);
      assert.ok(event?.value.type === "range");
      assert.equal(event.value.first, side === "left" ? 2 : -2);
      const [answer] = spanMeasure(rate, { start: 2, end: 2 }, side, {
        least: boundNumber(0), most: null, tolerance: 0,
      }, 0, 0, true);
      assert.equal(answer!.keeps, side === "left");
    }
  }
});

test("a left rate at a rounded seam changes on the same side as playback", () => {
  const { motion } = playSquat();
  const times = Float64Array.of(0.1, 0.15, 0.3);
  const count: number = 32;
  const period: number = times[2]! - times[0]!;
  const curve: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times,
    coefficients: Float64Array.of(0, 0.375, 0, 0, 0.01875, -0.125, 0, 0),
    repeats: { count, rise: Float64Array.of(0) },
  };
  const interval = { start: 0, end: 7 };
  const staged: IAutoMovieStagedMotion = {
    ...motion, interval, curves: [...motion.curves, curve],
    bodies: motion.bodies.map((body, index) => index === 0 ? body : {
      ...body, exists: [interval], coordinates: Int32Array.of(motion.curves.length, -1),
    }),
  };
  const source = sourceCoordinate(staged, { body: 1, coordinates: Int32Array.of(0), shares: null }, interval, 1, "m/s");
  let different: number = 0;
  for (let pass = 1; pass < count; ++pass) {
    const start: number = times[0]! + pass * period;
    const end: number = times[2]! + (pass - 1) * period;
    if (start !== end) ++different;
    assert.ok(source.cuts.includes(start) && source.cuts.includes(end));
    for (const t of [start, end]) {
      const left = source.read(t, "left");
      const right = source.read(t, "right");
      assert.ok(left.type === "range" && right.type === "range");
      assert.equal(left.first, t <= start ? -0.125 : 0.375);
      assert.equal(right.first, t < start ? -0.125 : 0.375);
    }
  }
  assert.ok(different > 0);
});

test("a left rate at a late seam skips prior passes and keeps the two sides of a turn", () => {
  const { motion } = playSquat();
  const use = { body: 1, coordinates: Int32Array.of(0, 1), shares: null };
  for (const count of [65536, 131072]) {
    let reads: number = 0;
    const curve: IAutoMovieStagedCurve = {
      kind: "scalar", width: 1,
      times: new Proxy(Float64Array.of(0, 1, 2), {
        get(target, key) {
          if (key !== "length") ++reads;
          return Reflect.get(target, key, target);
        },
      }),
      coefficients: Float64Array.of(0, 0.125, 0, 0, 0.125, -0.125, 0, 0),
      repeats: { count, rise: Float64Array.of(0) },
    };
    const end: number = 2 * count;
    const interval = { start: 0, end };
    const staged: IAutoMovieStagedMotion = {
      ...motion, interval, curves: [...motion.curves, curve],
      bodies: motion.bodies.map((body, index) => index === 0 ? body : {
        ...body, exists: [interval], coordinates: Int32Array.of(motion.curves.length, motion.curves.length),
      }),
    };
    const source = sourceCoordinate(staged, use, { start: end - 3, end }, 1, "m/s");
    for (const [at, sign] of [[end - 1, 1], [end - 2, -1], [end - 1, 1]] as const) {
      reads = 0;
      const left = source.read(at, "left");
      const right = source.read(at, "right");
      assert.ok(left.type === "range" && right.type === "range");
      assert.equal(left.first, 0.25 * sign);
      assert.equal(right.first, -0.25 * sign);
      assert.ok(reads <= 8 * (31 - Math.clz32(count)) + 80, String(reads));
    }
  }
});

test("curve interval witnesses refine the first ordinary crossing past the tolerance edge", () => {
  const interval = { start: 0, end: 2 };
  const source = sourceCubics("m", [], 0, (t) => Float64Array.of(t, 1, 0, 0), (t) => t);
  const bounds = { least: boundNumber(1), most: null };
  const leaf = judgeSource({
    source, question: { ...bounds, tolerance: 0.125 }, resolution: 0.03125,
    measure: 0, cost: 0, follows: false, side: "right", time: 0.001,
  });
  const judgement = judgeLeaves({
    predicate: { type: "within", measure: 0, bounds, holds: true, tolerance: 0.125, stated: {} },
    interval, leaves: [leaf], time: 0.001, first: true,
  });
  assert.ok(judgement.first !== null && judgement.first >= 0.999 && judgement.first <= 1);
});

test("curve interval witnesses never charge a rounded midpoint with a hidden maximum on a clipped leaf", () => {
  const start = 9_007_199_254_740_992;
  const motion = hinge(start, 4);
  const source = sourceCoordinate(motion, axis, motion.interval, 0, "deg");
  const clipped = { start, end: start + 2 };
  for (const every of [true, false]) {
    const leaf = judgeSource({
      source, question: { least: boundNumber(2), most: null, tolerance: 0.125 }, resolution: 0.03125,
      measure: 0, cost: 0, follows: false, side: "right", time: 2, every,
    });
    leaf.ask(motion.interval);
    const result = findWorst(leaf, [clipped], null, 2);
    assert.equal(result.second, start);
    assert.equal(result.miss, 8);
  }
});

test("curve interval witnesses retain a correction with no readable interior timestamp", () => {
  for (const start of [0, 9_007_199_254_740_992]) {
    const motion = hinge(start, 2);
    const axisCurve = motion.bodies[0]!.coordinates[0]!;
    const laid = {
      ...motion,
      curves: motion.curves.map((curve, index) => index === axisCurve
        ? { ...curve, coefficients: Float64Array.of(1, 0, 0, 0) } : curve),
    };
    const differences = compareCoordinate(motion, laid, 0, 0, 0.75, motion.interval);
    assert.equal(differences.length, 1);
    const only = differences[0]!;
    assert.equal(only.most, -1);
    assert.equal(only.worst, start === 0 ? 1 : null);
    if (start !== 0) {
      assert.deepEqual(only.interval, motion.interval);
      assert.equal(only.local?.crossings.length, 2);
      assert.equal(only.local?.extreme?.[0], 1);
    }
  }
});

test("curve interval witnesses isolate once across repeated pieces and denser output clocks", () => {
  for (const count of [16, 32]) {
    const base = hinge(0, 2, count, 2);
    const motion = {
      ...base, curves: base.curves.map((one, index) => index !== base.bodies[0]!.coordinates[0]!
        ? one : { ...one, coefficients: Float64Array.of(0, 3, -3, 1) }),
    };
    const reader = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion }));
    const source = sourceCoordinate(motion, axis, motion.interval, 1, "deg/s");
    // A rate question retains the original bound for exact differentiation.
    // Count reads of that operand by Geometry, after all lookup keys are made.
    const visits = [0, 0, 0, 0];
    let copies = 0;
    const ask = (level: number, slope: number = 0, measured = source) => {
      const bound = Float64Array.of(level, slope, 0, 0);
      const slice = bound.slice.bind(bound);
      bound.slice = (...args) => {
        ++copies;
        return new Proxy(slice(...args), {
          get(target, key) {
            if (typeof key === "string" && key >= "0" && key <= "3")
              visits[Number(key)] = visits[Number(key)]! + 1;
            return Reflect.get(target, key, target);
          },
        });
      };
      const interval = slope === 0 && measured === source ? motion.interval : { start: 0, end: 2 };
      return spanMeasure(measured, interval, "right", {
        least: { cuts: [], from: (at) => slope === 0 || at === 0
          ? bound : Float64Array.of(level + slope * at, slope, 0, 0) },
        most: null, tolerance: 0,
      }, 0, 0, true);
    };
    const first = ask(0.75);
    assert.deepEqual(first.filter((part) => !part.keeps).map((part) => part.worst),
      Array.from({ length: count }, (_, index) => 2 * index + 1));
    // One hull check, one threshold and one stationary polynomial (stationary skips bound[0]).
    assert.deepEqual(visits, [2, 3, 3, 3]);
    assert.equal(copies, 1);
    for (const fps of [30, 60]) {
      const frames = reader.batch(Array.from({ length: 2 * fps * count }, (_, index) => ({
        second: index / fps, side: "right" as const,
      })));
      assert.equal(frames.length, 2 * fps * count);
      for (let index = fps; index < frames.length; index += 2 * fps) {
        const body = frames[index]!.bodies[0]!;
        assert.ok(body.type === "present" && body.values[0] === index / fps);
      }
      assert.deepEqual(ask(0.75), first);
      assert.equal(copies, 1);
      assert.deepEqual(visits, [2, 3, 3, 3]);
    }
    assert.equal(ask(0.1875)[1]!.interval.start, 0.75);
    assert.deepEqual(visits, [4, 5, 5, 5]);
    assert.equal(copies, 2);
    const moving = ask(0.75, -0.75);
    assert.deepEqual(moving.filter((part) => !part.keeps).map(({ interval, worst }) => [interval, worst]),
      [[{ start: 0.75, end: 1 }, 0.875]]);
    // A moving bound requires a new derivative. It bypasses the constant hull check after reading bound[1].
    assert.deepEqual(visits, [5, 8, 7, 7]);
    assert.deepEqual(ask(0.75), first);
    assert.deepEqual(ask(0.75, -0.75), moving);
    assert.deepEqual(visits, [5, 8, 7, 7]);
    assert.equal(copies, 3);

    // Keep the level and the two-second clock. Changing only the
    // stroke to a rate of 3(t - 3/4)² must move both crossings.
    const edited = hinge(0, 2);
    const revised = sourceCoordinate({
      ...edited,
      curves: edited.curves.map((curve, index) => index !== edited.bodies[0]!.coordinates[0]!
        ? curve : { ...curve, coefficients: Float64Array.of(0, 27 / 16, -9 / 4, 1) }),
    }, axis, edited.interval, 1, "deg/s");
    const changed = ask(0.75, 0, revised);
    assert.deepEqual(changed.filter((part) => !part.keeps).map(({ interval, worst }) => [interval, worst]),
      [[{ start: 0.25, end: 1.25 }, 0.75]]);
    assert.deepEqual(ask(0.75), first);
    assert.deepEqual(ask(0.75, 0, revised), changed);
    assert.deepEqual(visits, [7, 11, 10, 10]);
    assert.equal(copies, 4);
  }
});

test("curve interval witnesses keep opposite hidden and readable band violations together", () => {
  const motion = hinge(9_007_199_254_740_992, 2);
  const source = sourceCoordinate(motion, axis, motion.interval, 0, "deg");
  const question = { least: boundNumber(0.25), most: boundNumber(0.75), tolerance: 0.01 };
  const answers = answerSources(null, [{ source, question, resolution: 0.0025 }],
    false, motion.interval, "right", 0.001, true);
  assert.equal(answers.length, 1);
  assert.equal(answers[0]!.worst, motion.interval.start);
  assert.equal(answers[0]!.outcome.type, "nearest");
  assert.deepEqual(answers[0]!.hidden?.map((one) => one.local?.extreme), [[1, -0.25, 0]]);
  const played = playStated({
    end: 2, bodies: [{ id: "hinge", fixed: true, rig: drawChain("arm", [{ length: 1 }]) }],
    statements: [{
      type: "goal", id: "band", when: spanOf(atMoment("start"), atMoment("last")),
      aim: {
        type: "measure", measure: { type: "coordinate", coordinate: { body: "hinge", of: "joint-1", axis: "turn" } },
        within: { least: 0.25, most: 0.75 }, tolerance: 0.01,
      },
    }],
  });
  const { faults } = measureFaults(played, played.numberOf("band"), motion.interval, () => motion);
  assert.equal(faults.length, 2);
  assert.equal(faults.find((one) => one.worst === motion.interval.start)?.remains.value, 0.25);
  assert.deepEqual(faults.find((one) => one.worst === null)?.local?.extreme, [1, -0.25, 0]);
});

test("cutAtBounds preserves exact unshifted end readings after splitting a cubic stroke", () => {
  // Stroke [3, 4] with c = [8, 0, -27, 18] has exact acceleration -54 at t=3 and +54 at t=4.
  const base = hinge(3, 1);
  const motion = {
    ...base,
    curves: base.curves.map((curve, index) =>
      index !== base.bodies[0]!.coordinates[0]!
        ? curve
        : {
            ...curve,
            times: Float64Array.of(3, 4),
            coefficients: Float64Array.of(8, 0, -27, 18),
          },
    ),
  };
  const source = sourceCoordinate(motion, axis, motion.interval, 2, "deg/s2");
  const question = {
    least: boundNumber(-50),
    most: boundNumber(50),
    tolerance: 0,
  };
  const parts = spanMeasure(source, motion.interval, "right", question, 0, 0.001, true);
  const failing = parts.filter((part) => part.keeps === false);
  assert.equal(failing.length, 2);
  assert.equal(failing[0]!.worst, 3);
  assert.equal(failing[0]!.peak, 4);
  assert.equal(failing[1]!.worst, 4);
  assert.equal(failing[1]!.peak, 4);
  assert.equal(failing[1]!.value.type === "range" ? failing[1]!.value.last : null, 54);
  assert.equal(failing[1]!.below?.last, -4);
});
