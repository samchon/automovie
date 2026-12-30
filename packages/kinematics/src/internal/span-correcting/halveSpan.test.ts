import type {
  IAutoMovieResolvedViolation,
  IAutoMovieStagingOutcome,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { ISolvedKnot } from "./ISolvedKnot";
import type { ISpanWork } from "./ISpanWork";
import { halveSpan } from "./halveSpan";

/** The error of a cubic over a time, which falls with the fourth power of its length. */
const cubicMiss = (start: number, end: number): number => {
  const square: number = (end - start) * (end - start);
  return square * square;
};

describe("Dividing the time between solved seconds", (): void => {
  test("a failed split consumes a subdivision but does not stop either adjacent check", () => {
    const interval = { start: 0, end: 1 };
    const work = { ...spanOf([0, 1]), between: [0.5], unjoined: [0.5], halved: [interval] };
    const next = halveSpan(work, [
      rateOf("acceleration", 0, 0.5, 0.25, 0),
      rateOf("acceleration", 0.5, 1, 0.75, 0),
    ], IDS);
    assert.deepEqual(next.ended, []);
    assert.deepEqual(next.work.between, [0.25, 0.5, 0.75]);
    assert.deepEqual(next.work.halved, [interval, { start: 0, end: 0.5 }, { start: 0.5, end: 1 }]);
    assert.deepEqual(next.work.unjoined, [0.5]);
    const missed = { ...missOf(0.5, 0.5, 1), worst: 0.5 };
    const atSplit = halveSpan(work, [missed], IDS);
    assert.deepEqual(atSplit.work.between, [0.375, 0.5]);
    assert.deepEqual(atSplit.work.halved, [interval, { start: 0, end: 0.5 }]);
    const met = { ...work, unjoined: undefined, knots: [0, 0.5, 1].map((at) => knotAt(at)) };
    assert.equal(halveSpan(met, [missed], IDS).work, met);
  });

  test("an acceleration miss reopens only the generated neighbours of the divided gap", () => {
    const initial = spanOf([0, 1]);
    const work = { ...initial, between: [0.5], knots: [0, 0.5, 1].map((at) => knotAt(at)) };
    const miss = rateOf("acceleration", 0, 0.5, 0.25, 0);
    const next = halveSpan(work, [miss], IDS).work;
    assert.deepEqual(next.rateGaps, [{ start: 0, end: 0.5 }]);
    assert.deepEqual(next.rateLimits, [{ start: 0, body: "b", part: "j" }]);
    assert.equal(halveSpan(work, [rateOf("speed", 0, 0.5, 0.25, 0)], IDS).work.rateLimits, undefined);
    assert.deepEqual(next.between, [0.25, 0.5]);
    assert.equal(halveSpan(work, [rateOf("speed", 0, 0.5, 0.25, 0)], IDS).work.rateGaps, undefined);
    assert.equal(halveSpan(work, [miss], IDS, undefined, undefined,
      new Map([[miss, { start: 0, end: 0.5 }]])).work.rateGaps, undefined);
  });

  test("a repeated request for an absent knot cannot consume another refinement", () => {
    const work = { ...spanOf([0, 1]), between: [0.5], halved: [{ start: 0, end: 1 }] };
    const missed = rateOf("acceleration", 0, 1, 0, 0);
    const result = halveSpan(work, [missed], IDS, undefined, undefined,
      new Map([[missed, { start: 0, end: 1 }]]));
    assert.equal(result.work, work);
    assert.deepEqual(result.ended.map(({ interval, rounds, remains }) => ({ interval, rounds, remains })), [
      { interval: { start: 0, end: 1 }, rounds: 1, remains: missed.remains },
    ]);
    // A peak at the start asks for the first quarter unless a pair of
    // fixed ends prescribes the midpoint. These are distinct requests.
    assert.deepEqual(halveSpan(work, [missed], IDS).work.between, [0.25, 0.5]);
    for (const bend of [false, true]) {
      const initial = spanOf([0, 1]);
      const first = halveSpan(bend ? {
        ...initial, span: { ...initial.span, bends: [{ second: 0.125, rate: 1000, acceleration: 0 }] },
      } : initial, [missed], IDS);
      assert.deepEqual(first.work.between, [bend ? 0.125 : 0.25]);
      assert.deepEqual(first.ended, []);
      assert.equal(first.work.halved.length, bend ? 0 : 1);
      const repeated = halveSpan(first.work, [missed], IDS);
      assert.equal(repeated.work, first.work);
      assert.deepEqual(repeated.ended, [{
        work: "refinement", bodies: ["b"], interval: { start: 0, end: 1 },
        rounds: bend ? 0 : 1, remains: missed.remains,
      }]);
    }
  });

  test("two solved seconds that name one instant leave no time to divide, and a short time between two instants does", (): void => {
    const start = 1;
    for (const steps of [1, 2, 1000]) {
      const end = start + steps * Number.EPSILON;
      const work = spanOf([start, end]);
      assert.equal(halveSpan(work, [rateOf("acceleration", start, end, start, 0)], IDS).work, work);
    }
    const end = start + 2 ** -20;
    const apart = halveSpan(spanOf([start, end]), [rateOf("acceleration", start, end, start, 0)], IDS);
    assert.deepEqual([apart.work.between, apart.ended], [[start + 2 ** -22], []]);
  });

  test("a bend that names one instant with a solved second gives no second beside it, and a real event does", (): void => {
    // 0.1 * 3.5 rounds to one step below 0.35.
    const below: number = 0.35 - Number.EPSILON / 4;
    const work = (second: number): ISpanWork => {
      const plain: ISpanWork = spanOf([0, 0.35, 1]);
      return { ...plain, span: { ...plain.span, bends: [{ second, rate: 1e9, acceleration: 0 }] } };
    };
    const wide = { ...missOf(0, 0.35, 1), worst: 0.2 };
    assert.deepEqual(halveSpan(work(below), [wide], IDS).work.between, [0.2]);
    assert.deepEqual(halveSpan(work(0.34), [wide], IDS).work.between, [0.34]);
    // What is most missed one step beside a solved second is missed at it.
    const missed = missOf(0, 0.35, 1);
    assert.deepEqual(halveSpan(work(2), [{ ...missed, worst: below }], IDS).work.between, []);
  });

  test("no second is solved nearer to another one than a solve can tell apart, whatever is missed", (): void => {
    const divide = (start: ISpanWork, apart: number): { readonly solves: number; readonly nearest: number; readonly told: number } => {
      let work: ISpanWork = start;
      for (;;) {
        const { knots } = work;
        const violations = knots.slice(1).map(({ second }, index) => rateOf("acceleration", knots[index]!.second, second, second, 0));
        const next = halveSpan(work, violations, IDS, undefined, undefined, undefined, apart);
        if (next.work === work) {
          const seconds: readonly number[] = knots.map(({ second }) => second);
          return {
            solves: work.between.length, told: next.ended.length,
            nearest: Math.min(...seconds.slice(1).map((second, index) => second - seconds[index]!)),
          };
        }
        work = {
          ...next.work,
          knots: [...work.span.seconds, ...next.work.between].sort((a, b) => a - b).map((second) => knotAt(second)),
        };
      }
    };
    // An acceleration that stays beside a pose is followed down to a 64th of the time by quarters alone.
    const free = divide(spanOf([0, 1]), 0);
    assert.ok(free.nearest < 1 / 16 && free.solves === 7);
    const held = divide(spanOf([0, 1]), 1 / 8);
    assert.ok(held.nearest >= 1 / 8 && held.solves < free.solves, JSON.stringify(held));
    assert.ok(held.told > 0);
    // Without room for two parts nothing is solved, and it is told. With just enough the middle is.
    const short = halveSpan(spanOf([0, 0.24]), [missOf(0, 0.24, 1)], IDS, undefined, undefined, undefined, 1 / 8);
    assert.deepEqual([short.work.between, short.ended.length], [[], 1]);
    assert.deepEqual(halveSpan(spanOf([0, 0.25]), [{ ...missOf(0, 0.25, 1), worst: 0.01 }], IDS, undefined, undefined, undefined, 1 / 8).work.between, [0.125]);
    // The error of a cubic over a long time is still divided as often as its size asks for.
    const allowed = { distance: 0.001, angle: 1 };
    assert.equal(halveSpan(spanOf([0, 1]), [missOf(0, 1, 1)], IDS, allowed, undefined, undefined, 0.01).work.between.length, 5);
    assert.equal(halveSpan(spanOf([0, 1]), [missOf(0, 1, 1)], IDS, allowed, undefined, undefined, 0.3).work.between.length, 2);
  });

  test("a bend nearer than that is taken at the least distance, unless no cubic up to there could follow it", (): void => {
    const chosen = (second: number, rate: number, asked: number = 1): readonly number[] => {
      const plain: ISpanWork = spanOf([0, 1]);
      return halveSpan({ ...plain, span: { ...plain.span, bends: [{ second, rate, acceleration: 0 }] } },
        [missOf(0, 1, asked)], IDS, { distance: 0.001, angle: 1 }, undefined, undefined, 1 / 8).work.between;
    };
    // A cubic over 1/8 s follows a jump of up to 27 / 4 * 8 = 54 tolerances for each second.
    for (const asked of [0.002, 1]) {
      assert.deepEqual(chosen(0.01, 50, asked), [0.125]);
      assert.deepEqual(chosen(0.99, 50, asked), [0.875]);
      assert.deepEqual(chosen(0.01, 60, asked), [0.01]);
      assert.deepEqual(chosen(0.4, 50, asked), [0.4]);
    }
    // In a gap shorter than twice the least spacing, a bend that a cubic over the least spacing follows
    // adds no second closer than that spacing, whereas a sharper event still does.
    const shortPlain: ISpanWork = spanOf([0, 0.2]);
    const gentle = halveSpan(
      { ...shortPlain, span: { ...shortPlain.span, bends: [{ second: 0.01, rate: 50, acceleration: 0 }] } },
      [missOf(0, 0.2, 1)],
      IDS,
      { distance: 0.001, angle: 1 },
      undefined,
      undefined,
      1 / 8,
    );
    assert.deepEqual([gentle.work.between, gentle.ended.length], [[], 1]);
    const sharp = halveSpan(
      { ...shortPlain, span: { ...shortPlain.span, bends: [{ second: 0.01, rate: 60, acceleration: 0 }] } },
      [missOf(0, 0.2, 1)],
      IDS,
      { distance: 0.001, angle: 1 },
      undefined,
      undefined,
      1 / 8,
    );
    assert.deepEqual([sharp.work.between, sharp.ended.length], [[0.01], 0]);
  });

  test("corners returned for one gap stay separated from each other by the least spacing", (): void => {
    const plain: ISpanWork = spanOf([0, 1]);
    const corners = (): readonly number[] => [0.25, 0.26, 0.4, 0.41, 0.6];
    assert.deepEqual(
      halveSpan(plain, [missOf(0, 1, 0.002)], IDS, { distance: 0.001, angle: 1 }, corners, undefined, 0.1).work.between,
      [0.25, 0.4, 0.6],
    );
    assert.deepEqual(
      halveSpan(plain, [missOf(0, 1, 0.002)], IDS, { distance: 0.001, angle: 1 }, corners, undefined, 0).work.between,
      [0.25, 0.26, 0.4, 0.41, 0.6],
    );
  });

  test("a moving corner gets the spacing of the current solve before either side is discarded", () => {
    const corners = (_statement: number, _time: unknown, worst: number, apart = 0) => {
      const radius = Math.max(1 / 64, apart / 2);
      return [worst - radius, worst + radius];
    };
    const split = halveSpan(spanOf([0, 1]), [missOf(0, 1, 0.002)], IDS,
      { distance: 0.001, angle: 1 }, corners, undefined, 1 / 16);
    assert.deepEqual(split.work.between, [0.46875, 0.53125]);
  });

  test("only a joint restriction changes the reference of later splits", (): void => {
    const work = spanOf([0, 1]);
    const miss = missOf(0, 1, 1);
    for (const field of ["range", "swing", "border", "clearance", "support", "speed", "acceleration"]) {
      const first = halveSpan(work, [{
        ...miss, statement: -1,
        of: { type: "limit", body: "b", part: "j", field, limit: { value: 1, unit: "share" } },
      }], IDS).work;
      const later = halveSpan({
        ...first, knots: [0, 0.5, 1].map((second) => knotAt(second)),
      }, [{ ...miss, worst: 0.25 }], IDS).work;
      assert.equal(later.between.includes(0.25), true);
      assert.equal(later.jointLimited === true, ["range", "swing", "border"].includes(field), field);
    }
  });

  test("a miss that falls with its time needs few solves and leaves nothing to tell", (): void => {
    // The error of a cubic falls with the fourth power, to 1/4096 after three halvings.
    const { solves, ended } = refine(spanOf([0, 1]), cubicMiss);
    assert.equal(solves, 1 + 2 + 4);
    assert.deepEqual(ended, []);
  });

  test("a miss that no solve makes smaller ends after three halvings, and all of it is told", (): void => {
    for (const size of [1, Infinity]) {
      const { solves, ended } = refine(spanOf([0, 1]), () => size);
      // Nine solved moments with both first seconds.
      assert.equal(solves, 1 + 2 + 4);
      assert.equal(ended.length, 1 + solves);
      assert.deepEqual([ended[0]!.work, ended[0]!.bodies, ended[0]!.rounds], ["refinement", ["b"], 3]);
      assert.deepEqual(ended[0]!.remains, { value: size, unit: "m" });
    }
  });

  test("each time between two first seconds has its own halvings", (): void => {
    assert.equal(refine(spanOf([0, 1, 3]), () => 1).solves, 2 * (1 + 2 + 4));
  });

  test("a jump between two poses is told once, and what lies beside it is mended", (): void => {
    // The jump at 0.3 keeps its size in every part, and the most is missed in the middle of it.
    const { solves, ended } = refine(spanOf([0, 1]), (start, end) => (start < 0.3 && 0.3 < end ? 1 : cubicMiss(start, end)));
    assert.equal(ended.length, 1);
    assert.deepEqual(ended[0]!.interval, { start: 0.25, end: 0.375 });
    assert.ok(solves <= 7);
  });

  test("a narrow miss is solved where it lies", (): void => {
    const narrow = (at: number): ReturnType<typeof refine> =>
      refine(spanOf([0, 1]), (start, end) => (start < at && at < end ? 1 : 0), () => at);
    assert.deepEqual([narrow(0.3).solves, narrow(0.3).ended], [1, []]);
    // Near a solved second the times beside it are quartered, and what is left behind three of them is told.
    assert.deepEqual([narrow(0.1).solves, narrow(0.1).ended], [2, []]);
    assert.deepEqual([narrow(0.01).solves, narrow(0.01).ended.length], [3, 1]);
  });

  test("a time in which something bends is divided at the bend, and that is none of the three halvings", (): void => {
    const bends = [{ second: 0.3, rate: 0, acceleration: 1000 }, { second: 0.45, rate: 1000, acceleration: 0 }];
    // A cubic follows each side of a bend, and none follows across it.
    const missed = (start: number, end: number): number =>
      bends.some(({ second }) => start < second && second < end) ? 1 : cubicMiss(start, end);
    const plain: ISpanWork = spanOf([0, 1]);
    const bent: ISpanWork = { ...plain, span: { ...plain.span, bends } };
    const met = refine(bent, missed);
    assert.deepEqual(met.ended, []);
    assert.ok(bends.every(({ second }) => met.seconds.includes(second)));
    // Without them both bends stay between solved seconds and are told, after more solves.
    const halved = refine(plain, missed);
    assert.equal(halved.ended.length, 2);
    assert.deepEqual([met.solves, halved.solves], [6, 7]);
    // Nothing ends sooner or later where no solve helps: three halvings in each of three times.
    assert.equal(refine(bent, () => 1).solves, 2 + 3 * (1 + 2 + 4));
  });

  test("a miss that spreads over all of a time takes every bend in it at once, and a narrow one the nearest", (): void => {
    const plain: ISpanWork = spanOf([0, 1]);
    const chosen = (count: number, acceleration: number, ...misses: readonly IAutoMovieResolvedViolation[]): readonly number[] => {
      const bends = Array.from({ length: count }, (_, index) => ({ second: (index + 1) / (count + 1), rate: 0, acceleration }));
      return halveSpan({ ...plain, span: { ...plain.span, bends } }, misses, IDS, { distance: 0.001, angle: 1 }).work.between;
    };
    const every: readonly number[] = Array.from({ length: 10 }, (_, index) => (index + 1) / 11);
    const wide = missOf(0, 1, 0.02);
    const narrow: IAutoMovieResolvedViolation = { ...missOf(0.35, 0.4, 0.02), worst: 4 / 11 };
    assert.deepEqual(chosen(10, 1e5, wide), every);
    assert.deepEqual(chosen(10, 1e5, narrow), [4 / 11]);
    assert.deepEqual([chosen(10, 1e5, narrow, wide), chosen(10, 1e5, wide, narrow)], [every, every]);
    // At 0.4 the jump strays by 1.05 tolerances over the whole, and in the middle by 0.46. Over the 0.6 that are left it is at most 0.58.
    assert.deepEqual(chosen(9, 100, wide), [0.4]);
  });

  test("a miss that spreads over all of a time is divided at once into as many pieces as its size asks for", (): void => {
    const allowed = { distance: 0.001, angle: 1 };
    // Both leave nothing to tell. 1000 tolerances ask for 1000^(1/4) = 5.6 pieces, and halves come to 8.
    const [whole, halves] = [refine(spanOf([0, 1]), cubicMiss, undefined, allowed), refine(spanOf([0, 1]), cubicMiss)];
    assert.deepEqual([whole.ended, halves.ended], [[], []]);
    assert.deepEqual([whole.solves, whole.checks, halves.solves, halves.checks], [5, 2, 7, 4]);
    const between = (violation: IAutoMovieResolvedViolation): number => halveSpan(spanOf([0, 1]), [violation], IDS, allowed).work.between.length;
    // 16 tolerances are gone with one second, and more than that are not.
    assert.deepEqual([0.016, 0.017, 0.081, 0.082, 10].map((size) => between(missOf(0, 1, size))), [1, 2, 2, 3, 7]);
    // The error of a cubic by 1000 tolerances is above one in 0.984 of its time. What covers less lies in a narrow place.
    assert.deepEqual([[0.007, 0.993], [0.01, 0.99], [0, 0.5]].map(([start, end]) => between(missOf(start!, end!, 1))), [5, 1, 1]);
    // A limit is no way that a cubic follows.
    assert.equal(between({ ...missOf(0, 1, 1), of: { type: "limit", body: "b", part: "j", field: "range", limit: { value: 1, unit: "deg" } } }), 1);
    // Where no solve helps, it ends after as many solves as by halves.
    const stuck = refine(spanOf([0, 1]), () => 5, undefined, allowed);
    assert.deepEqual([stuck.solves, stuck.ended.length], [7, 8]);
  });

  test("a miss that spreads over a time is divided in the middle, and a narrow one where it lies", (): void => {
    const allowed = { distance: 0.001, angle: 1 };
    const chosen = (start: number, end: number, value: number, worst: number, halved: number = 0): readonly number[] => {
      const work: ISpanWork = { ...spanOf([2.5, 3]), halved: Array.from({ length: halved }, () => ({ start: 2.5, end: 3 })) };
      return halveSpan(work, [{ ...missOf(start, end, value), worst }], IDS, allowed).work.between;
    };
    // Ten tolerances of a cubic are above one in 0.83 of the time.
    assert.deepEqual(chosen(2.54, 2.96, 0.01, 2.8125), [2.75]);
    assert.deepEqual(chosen(2.8, 2.82, 0.01, 2.8125), [2.8125]);
    // One that is just missed covers little even as a cubic, but the middle is in it.
    assert.deepEqual(chosen(2.7, 2.83, 0.00105, 2.8125), [2.75]);
    assert.deepEqual(chosen(2.77, 2.9, 0.00105, 2.8125), [2.8125]);
    // The last division makes two parts of a miss that asks for more.
    assert.deepEqual(chosen(2.5, 3, 1, 2.8125, 2), [2.75]);
  });

  test("a bend divides its time at its own place, however near that is to a solved second, unless a cubic can follow it", (): void => {
    const plain: ISpanWork = spanOf([0, 1]);
    const chosen = (second: number, acceleration: number, worst: number = 0.5): ISpanWork =>
      halveSpan({ ...plain, span: { ...plain.span, bends: [{ second, rate: 0, acceleration }] } }, [{ ...missOf(0, 1, 1), worst }], IDS).work;
    // With 0.3 of the time before it the cubic strays by 1/66.3 of the jump.
    assert.deepEqual(chosen(0.3, 67).between, [0.3]);
    assert.deepEqual(chosen(0.3, 66).between, [0.5]);
    // With 0.14 it is 1/72.4, and with 0.01 it is 1/692.
    for (const second of [0.14, 0.86]) {
      const { between, halved } = chosen(second, 100, 0.39);
      assert.deepEqual([between, halved], [[second], []]);
    }
    for (const second of [0.01, 0.99]) {
      assert.deepEqual(chosen(second, 100, 0.39).between, [0.39]);
      assert.deepEqual(chosen(second, 1000, 0.39).between, [second]);
    }
    for (const second of [0, 1, 2]) assert.deepEqual(chosen(second, 1000).between, [0.5]);
    assert.deepEqual(halveSpan({
      ...plain, knots: [0, 0.04, 1].map((second) => knotAt(second)),
      span: { ...plain.span, bends: [{ second: 0.01, rate: 1000, acceleration: 0 }] },
    }, [missOf(0, 0.04, 1)], IDS).work.between, [0.01]);
  });

  test("a time beside a stretched chain is divided at the quarter nearest to it, and only for the place that was let go", (): void => {
    const allowed = { distance: 0.001, angle: 1 };
    const work = (...stretched: readonly number[]): ISpanWork => ({
      ...spanOf([0, 1]),
      knots: [0, 1].map((second) => ({ ...knotAt(second), ...(stretched.includes(second) ? { yields: Int32Array.of(3) } : {}) })),
    });
    const wide = missOf(0, 1, 1);
    const chosen = (from: ISpanWork, miss: AutoMovieKinematicsBaseChecking.IViolation = wide): readonly number[] =>
      halveSpan(from, [miss], IDS, allowed).work.between;
    assert.deepEqual([chosen(work(0)), chosen(work(1))], [[0.25], [0.75]]);
    assert.deepEqual(chosen(work(0), { ...wide, remains: { value: 20, unit: "deg" } }), [0.25]);
    // Neither side or both sides tell no direction, and another statement or a rate is no way that was let go.
    const plain = chosen(work());
    assert.equal(plain.length, 5);
    assert.deepEqual(chosen(work(0, 1)), plain);
    assert.deepEqual(chosen(work(0), { ...wide, statement: 4 }), plain);
    assert.deepEqual(chosen(work(0), rateOf("acceleration", 0, 1, 0.5, 0)), [0.5]);
    // What a cubic beside the chain errs by is a share of its time, so three divisions leave a 64th of it.
    let now: ISpanWork = work(0);
    for (let first: number = 1; first > 1 / 64; ) {
      now = halveSpan(now, [missOf(0, first, 0.053 * first)], IDS, allowed).work;
      first = now.between[0]!;
      now = { ...now, knots: [now.knots[0]!, ...now.between.map((second) => knotAt(second)), now.knots.at(-1)!] };
    }
    assert.deepEqual(now.between, [1 / 64, 1 / 16, 1 / 4]);
    assert.equal(halveSpan(now, [missOf(0, 1 / 64, 1)], IDS, allowed).ended.length, 1);
  });

  test("a corner of what is tied is gone around between its two seconds, and that is one of the three halvings", (): void => {
    const asked: unknown[][] = [];
    const cornersOf = (...props: readonly unknown[]): readonly number[] => (asked.push([...props]), [0.29, 0.31]);
    const { between, halved } = halveSpan(spanOf([0, 1]), [missOf(0, 1, 10)], IDS, { distance: 0.001, angle: 1 }, cornersOf).work;
    assert.deepEqual([between, halved], [[0.29, 0.31], [{ start: 0, end: 1 }]]);
    assert.deepEqual(asked, [[3, { start: 0, end: 1 }, 0.5]]);
    // What moves away with each solve ends like any other miss.
    const spent: ISpanWork = { ...spanOf([0, 1]), halved: [0, 1, 2].map(() => ({ start: 0, end: 1 })) };
    assert.deepEqual(halveSpan(spent, [missOf(0, 1, 10)], IDS, undefined, cornersOf).ended.length, 1);
  });

  test("several misses in one time get one second at a check", (): void => {
    const other: IAutoMovieResolvedViolation = { ...missOf(0, 1, 1), statement: 4, worst: 0.7 };
    assert.deepEqual(halveSpan(spanOf([0, 1]), [missOf(0, 1, 1), other], IDS).work.between, [0.5]);
  });

  test("a miss between two seconds goes on where only one of them could not be met", (): void => {
    const work = (left: IAutoMovieStagingOutcome, right: IAutoMovieStagingOutcome): ISpanWork => ({
      ...spanOf([0, 1]),
      knots: [knotAt(0, left), knotAt(1, right)],
    });
    const violation: IAutoMovieResolvedViolation = missOf(0, 1, 1);
    assert.deepEqual(halveSpan(work(NEAREST, MET), [violation], IDS).work.between, [0.5]);
    const both: ISpanWork = work(NEAREST, NEAREST);
    assert.equal(halveSpan(both, [violation], IDS).work, both);
    const small = { ...NEAREST, remains: { value: 0.1, unit: "m" as const } };
    assert.deepEqual(halveSpan(work(small, small), [violation], IDS).work.between, [0.5]);
    for (const sign of [1, -1]) {
      const missed = missOf(0, 1, sign);
      const opposite = { ...NEAREST, remains: { value: -sign, unit: "m" as const } };
      const blocked = work(NEAREST, opposite);
      assert.equal(halveSpan(blocked, [missed], IDS).work, blocked);
      for (const lesser of [small, MET, { ...NEAREST, remains: { value: 2, unit: "deg" as const } }]) {
        for (const open of [work(lesser, opposite), work(opposite, lesser)]) {
          assert.deepEqual(halveSpan(open, [missed], IDS).work.between, [0.5]);
          const gap = { start: 0, end: 1 };
          const exhausted = halveSpan({ ...open, halved: [gap, gap, gap] }, [missed], IDS);
          assert.deepEqual(exhausted.ended.map((one) => one.remains), [missed.remains]);
        }
      }
      assert.deepEqual(halveSpan(blocked, [{ ...missed, statement: 4 }], IDS).work.between, [0.5]);
    }
  });

  test("a balance that a copy misses is solved, and one that no solve could place is not", (): void => {
    const unborne: IAutoMovieResolvedViolation = {
      ...missOf(0, 1, 1), statement: -1, of: { type: "limit", body: "b", part: "mass", field: "support", limit: { value: 0, unit: "m" } },
    };
    const work: ISpanWork = spanOf([0, 1]);
    assert.equal(halveSpan(work, [unborne], IDS).work, work);
    assert.deepEqual(halveSpan({ ...work, copied: true }, [unborne], IDS).work.between, [0.5]);
  });

  test("a miss at a solved second and a speed that no way between the poses keeps add nothing", (): void => {
    const work: ISpanWork = spanOf([0, 0.5, 1]);
    const answer = halveSpan(work, [{ ...missOf(0, 1, 1), worst: 0.5 }, rateOf("speed", 0, 0.5, 0.25, 1)], IDS);
    assert.equal(answer.work, work);
    assert.deepEqual(answer.ended, []);
  });

  test("a support miss at a knot needs an adjustable pressure on that body and side", () => {
    const missed: IAutoMovieResolvedViolation = {
      ...missOf(0, 0.1, 1), worst: 0, statement: -1,
      of: { type: "limit", body: "b", part: "mass", field: "support", limit: { value: 0, unit: "m" } },
    };
    const edge = (second: number, body: number): ISolvedKnot => ({
      ...knotAt(second, MET, true),
      asked: [{
        statements: new Int32Array(0), after: new Int32Array(0),
        unknowns: [{ body, root: true, coordinates: new Int32Array(0) }],
      }],
    });
    const work = spanOf([0, 1, 2]);
    for (const body of [0, 1]) {
      const next = halveSpan({ ...work, knots: [knotAt(0), edge(1, body), edge(2, 1)] }, [missed], IDS);
      assert.deepEqual(next.work.between, body === 1 ? [0.25] : []);
      assert.deepEqual(next.ended, []);
    }
  });

  test("a support miss at a knot refines the cubic on the affected side", (): void => {
    const work: ISpanWork = {
      ...spanOf([0, 1, 3]),
      knots: [0, 1, 3].map((second) => knotAt(second, MET, true)),
    };
    const between = (start: number, end: number, worst: number): readonly number[] =>
      halveSpan(work, [{
        ...missOf(start, end, 1), worst, statement: -1,
        of: { type: "limit", body: "b", part: "mass", field: "support", limit: { value: 0, unit: "m" } },
      }], IDS).work.between;
    assert.deepEqual(between(0, 0.1, 0), [0.25]);
    assert.deepEqual(between(2.9, 3, 3), [2.5]);
    assert.deepEqual(between(0.9, 1, 1), [0.75]);
    assert.deepEqual(between(1, 1.1, 1), [1.5]);
    assert.deepEqual(between(1, 1, 1), []);
  });

  test("a rate that only the cubic passes gets a second, also where it is greatest at a solved one", (): void => {
    const work: ISpanWork = spanOf([0, 1, 3]);
    const between = (...one: Parameters<typeof rateOf>): readonly number[] => halveSpan(work, [rateOf(...one)], IDS).work.between;
    assert.deepEqual(between("speed", 0.25, 0.75, 0.5, 0), [0.5]);
    assert.deepEqual(between("acceleration", 0, 0.25, 0, 0), [0.25]);
    assert.deepEqual(between("acceleration", 2.5, 3, 3, 0), [2.5]);
    // On both sides of a solved second the longer time is divided first.
    assert.deepEqual(between("acceleration", 0.75, 1.25, 1, 0), [1.5]);
    assert.deepEqual(between("acceleration", 0.75, 1, 1, 0), [0.75]);
    assert.deepEqual(between("acceleration", 1, 1, 1, 0), []);
  });

  test("only the speed of the joint proved unreachable between these two poses stops asking for divisions", () => {
    const work = { ...spanOf([0, 1, 3]), unreachable: [{ start: 0, end: 1, body: 1, part: "j" }] };
    const speed = rateOf("speed", 0, 1, 0.5, 0);
    assert.equal(speed.of.type, "limit");
    const other = { ...speed, of: { ...speed.of, part: "other" } };
    const earlier = { ...speed, of: { ...speed.of, body: "a" }, bodies: Int32Array.of(0) };
    const between = (...violations: readonly typeof speed[]) => halveSpan(work, violations, IDS).work.between;
    assert.deepEqual(between(speed), []);
    assert.deepEqual(halveSpan({ ...work, unreachable: [{ ...work.unreachable[0]!, ambiguous: true }] }, [speed], IDS).work.between, [0.5]);
    assert.deepEqual(between(speed, other), [0.5]);
    assert.deepEqual(between(earlier), [0.5]);
    assert.deepEqual(between(rateOf("speed", 1, 3, 2, 0)), [2]);
    assert.deepEqual(between(rateOf("acceleration", 0, 1, 0.5, 0)), [0.5]);
  });

  test("a statement miss already within tolerance adds no second and reports no round", (): void => {
    const allowed = { distance: 0.001, angle: 1 };
    const plain: ISpanWork = spanOf([0, 1]);
    const stretched: ISpanWork = {
      ...plain,
      knots: [
        { ...knotAt(0), yields: Int32Array.of(3) },
        knotAt(1),
      ],
    };
    for (const work of [plain, stretched]) {
      for (const remains of [
        { value: 0.001, unit: "m" as const },
        { value: -0.0005, unit: "m" as const },
        { value: 1, unit: "deg" as const },
        { value: -0.5, unit: "deg" as const },
      ]) {
        const result = halveSpan(work, [{ ...missOf(0, 1, remains.value), remains }], IDS, allowed);
        assert.equal(result.work, work);
        assert.deepEqual(result.ended, []);
      }
      // Positive control: a residual above tolerance still splits the gap.
      for (const remains of [
        { value: 0.00105, unit: "m" as const },
        { value: 1.05, unit: "deg" as const },
      ]) {
        const result = halveSpan(work, [{ ...missOf(0, 1, remains.value), remains }], IDS, allowed);
        assert.ok(result.work.between.length >= 1, JSON.stringify(remains));
        assert.deepEqual(result.ended, []);
      }
    }
  });

  test("generated seconds respect staging time tolerance while declared discontinuities stay distinct", (): void => {
    const coarse = { distance: 0.001, angle: 1, time: 0.05 };
    const fine = { distance: 0.001, angle: 1, time: 0.01 };
    // A gap shorter than twice the time tolerance is not divided, and reports its round.
    const shortGap = halveSpan(spanOf([0, 0.08]), [missOf(0, 0.08, 1)], IDS, coarse);
    assert.deepEqual([shortGap.work.between, shortGap.ended.length], [[], 1]);
    // Positive control: the same gap splits under a finer time tolerance, capped by time spacing.
    const splitShort = halveSpan(spanOf([0, 0.08]), [missOf(0, 0.08, 0.002)], IDS, fine);
    assert.deepEqual([splitShort.work.between, splitShort.ended.length], [[0.04], 0]);
    const cappedWide = halveSpan(spanOf([0, 0.08]), [missOf(0, 0.08, 1)], IDS, { distance: 0.001, angle: 1, time: 0.03 });
    assert.deepEqual([cappedWide.work.between, cappedWide.ended.length], [[0.04], 0]);
    // A new candidate within staging time tolerance of an already-requested generated second is skipped.
    const withBetween: ISpanWork = { ...spanOf([0, 1]), between: [0.25] };
    const nearExisting = halveSpan(withBetween, [{ ...missOf(0.24, 0.3, 0.01), worst: 0.27 }], IDS, coarse);
    assert.equal(nearExisting.work, withBetween);
    assert.equal(nearExisting.ended.length, 1);
    const farExisting = halveSpan(withBetween, [{ ...missOf(0.55, 0.65, 0.01), worst: 0.6 }], IDS, coarse);
    assert.deepEqual(farExisting.work.between, [0.25, 0.6]);
    // Two declared knots closer than time tolerance stay distinct boundaries in `solved`.
    const discontinuous: ISpanWork = spanOf([0, 0.5, 0.51, 1]);
    const afterJump = halveSpan(discontinuous, [{ ...missOf(0.51, 1, 0.01), worst: 0.75 }], IDS, coarse);
    assert.deepEqual(afterJump.work.between, [0.755]);
  });

  test("an interior miss chooses the split ahead of a boundary rate limit in the same time", (): void => {
    const work: ISpanWork = spanOf([0, 1]);
    const boundary: AutoMovieKinematicsBaseChecking.IViolation = rateOf("acceleration", 0, 0.25, 0, 0);
    const interior: IAutoMovieResolvedViolation = { ...missOf(0, 1, 1), worst: 0.5 };
    assert.deepEqual(halveSpan(work, [boundary, interior], IDS).work.between, [0.5]);
    assert.deepEqual(halveSpan(work, [interior, boundary], IDS).work.between, [0.5]);
  });

  test("retain necessary jerk splits when no other bend dominates", () => {
    const plain = spanOf([0, 1]);
    const miss = { ...missOf(0, 1, 0.1), worst: 0.48 };
    for (const seconds of [[0.375], [0.25, 0.75], [0.75, 0.25]]) {
      const bends = seconds.map((second) => ({ second, rate: 0, acceleration: 0, jerk: 50000 }));
      const work = { ...plain, span: { ...plain.span, bends } };
      const answer = halveSpan(work, [miss], IDS, { distance: 0.001, angle: 1 });
      assert.deepEqual(answer.work.between, [...seconds].sort((a, b) => a - b));
      assert.deepEqual(answer.work.halved, []);
      assert.deepEqual(answer.ended, []);
    }
  });

  test("dominant bends silence adjacent eased-step jerk bends and read the bend list once", (): void => {
    const plain: ISpanWork = spanOf([0, 1.8]);
    // Four strong rate/acceleration bends paired with four nearby C2 eased-step jerk jumps
    // whose stray across [0.5, 0.9] and [1.0, 1.4] collapses below 1 (~0.089) once the strong
    // bends are placed, plus 40 outside bends to guard O(|bends|) filtering in bendsWithin.
    const rawBends = [
      { second: 0.5, rate: 500, acceleration: 2000, jerk: 0 },
      { second: 0.50788, rate: 0, acceleration: 0, jerk: 50000 },
      { second: 0.89212, rate: 0, acceleration: 0, jerk: 50000 },
      { second: 0.9, rate: 500, acceleration: 2000, jerk: 0 },
      { second: 1.0, rate: 500, acceleration: 2000, jerk: 0 },
      { second: 1.00788, rate: 0, acceleration: 0, jerk: 50000 },
      { second: 1.39212, rate: 0, acceleration: 0, jerk: 50000 },
      { second: 1.4, rate: 500, acceleration: 2000, jerk: 0 },
      ...Array.from({ length: 40 }, (_, i) => ({
        second: 2 + i * 0.1, rate: 500, acceleration: 2000, jerk: 0,
      })),
    ];
    let bendReads: number = 0;
    const countedBends = new Proxy(rawBends, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++bendReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const work: ISpanWork = { ...plain, span: { ...plain.span, bends: countedBends } };
    const allowed = { distance: 0.001, angle: 1 };
    // Wide miss: old bendsWithin picked 0.50788 first and emitted all 8 interior bends.
    const wide = { ...missOf(0, 1.8, 0.05), worst: 0.52 };
    const wideOut = halveSpan(work, [wide], IDS, allowed).work.between;
    assert.deepEqual(wideOut, [0.5, 0.9, 1.0, 1.4]);
    // nearestBend reads rawBends once, bendsWithin filters rawBends once = 2 * |rawBends|
    // (old code rescanned all 48 bends on every recursive sub-interval: >= 17 * 48 = 816 reads).
    assert.equal(bendReads, 2 * rawBends.length);
    // Narrow miss near 0.50788: dominant bend 0.5 wins over 0.50788 (old nearestBend picked 0.50788).
    const narrow = { ...missOf(0.5, 0.54, 0.02), worst: 0.52 };
    assert.deepEqual(halveSpan({ ...plain, span: { ...plain.span, bends: rawBends } }, [narrow], IDS, allowed).work.between, [0.5]);
  });

  test("halveSpan reads halving history once across N vs 2N violations while preserving exhausted-gap reports (#7908)", (): void => {
    const measure = (violationCount: number) => {
      const gapCount: number = 64;
      const seconds: number[] = Array.from({ length: gapCount + 1 }, (_, i) => i);
      // 32 halving records: gaps [0, 1]..[3, 4] are covered 3 times (exhausted), later gaps covered 1 time.
      const rawHalved = [
        { start: 0, end: 4 },
        { start: 0, end: 4 },
        { start: 0, end: 4 },
        ...Array.from({ length: 29 }, (_, i) => ({ start: 4 + i * 2, end: 6 + i * 2 })),
      ];
      let halvedReads: number = 0;
      const countedHalved = new Proxy(rawHalved, {
        get(target, prop, receiver) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++halvedReads;
          return Reflect.get(target, prop, receiver);
        },
      });
      const base = spanOf(seconds);
      const work: ISpanWork = { ...base, halved: countedHalved };
      const violations = Array.from({ length: violationCount }, (_, i) => {
        const g: number = i % gapCount;
        return missOf(g, g + 1, 0.5);
      });
      const out = halveSpan(work, violations, IDS);
      return { halvedReads, between: out.work.between, ended: out.ended };
    };
    const rN = measure(32);
    const r2N = measure(64);
    // Difference-array prepass reads each halving record once plus one final spread (2 * 32 = 64),
    // strictly constant across N = 32 and 2N = 64 violations (no per-violation filter scan!).
    assert.equal(rN.halvedReads, 64);
    assert.equal(r2N.halvedReads, 64);
    // Exhausted gaps [0, 1]..[3, 4] retain failed-boundary refinement reports while unexhausted gaps subdivide.
    assert.equal(rN.ended.length, 4);
    assert.equal(rN.between.length, 28);
    assert.equal(r2N.ended.length, 4);
    assert.equal(r2N.between.length, 60);
  });
});

const IDS: readonly string[] = ["a", "b"];
const MET: IAutoMovieStagingOutcome = { type: "met", remains: { value: 0, unit: "m" }, by: "proof" };
const NEAREST: IAutoMovieStagingOutcome = { type: "nearest", remains: { value: 1, unit: "m" }, against: [] };

/** Halve until nothing is added, with a miss that follows from each time between two seconds. */
function refine(
  start: ISpanWork,
  missed: (start: number, end: number) => number,
  worst: (start: number, end: number) => number = (start, end) => (start + end) / 2,
  tolerance?: Parameters<typeof halveSpan>[3],
): { readonly solves: number; readonly checks: number; readonly seconds: readonly number[]; readonly ended: ReturnType<typeof halveSpan>["ended"] } {
  let work: ISpanWork = start;
  for (let checks: number = 1; ; ++checks) {
    const { knots } = work;
    const violations: readonly IAutoMovieResolvedViolation[] = knots.slice(1).flatMap(({ second }, index) => {
      const amount: number = missed(knots[index]!.second, second);
      const from: number = knots[index]!.second;
      return amount > 0.001 ? [{ ...missOf(from, second, amount), worst: worst(from, second) }] : [];
    });
    const next: ReturnType<typeof halveSpan> = halveSpan(work, violations, IDS, tolerance);
    if (next.work === work) return { solves: work.between.length, checks, seconds: work.between, ended: next.ended };
    work = {
      ...next.work,
      knots: [...work.span.seconds, ...next.work.between].sort((a, b) => a - b).map((second) => knotAt(second)),
    };
  }
}

function missOf(start: number, end: number, value: number): IAutoMovieResolvedViolation {
  return {
    of: { type: "statement", statement: { path: ["goals", "0"], passes: [] } },
    statement: 3,
    bodies: Int32Array.of(1),
    interval: { start, end },
    worst: (start + end) / 2,
    remains: { value, unit: "m" },
  };
}

/** A joint whose speed or acceleration passes its limit by 1, of which every way passes `certain`. */
function rateOf(field: "speed" | "acceleration", start: number, end: number, worst: number, certain: number): AutoMovieKinematicsBaseChecking.IViolation {
  return {
    ...missOf(start, end, 1), worst, certain, statement: -1,
    of: { type: "limit", body: "b", part: "j", field, limit: { value: 1, unit: field === "speed" ? "deg/s" : "deg/s2" } },
  };
}

function knotAt(second: number, outcome?: IAutoMovieStagingOutcome, edge: boolean = false): ISolvedKnot {
  return {
    second,
    pose: { bodies: [] },
    asked: [],
    parts:
      outcome === undefined
        ? []
        : [
            {
              pose: { bodies: [] },
              answers: [{ statement: edge ? -1 : 3, pair: -1, part: edge ? "edge" : null, outcome }],
              limits: [],
              rounds: 1,
              stopped: "settled",
              eased: true,
            },
          ],
  };
}

function spanOf(seconds: readonly number[]): ISpanWork {
  const interval = { start: seconds[0]!, end: seconds.at(-1)! };
  return {
    span: {
      interval,
      violated: interval,
      violations: new Int32Array(0),
      statements: Int32Array.of(3),
      worst: interval.start,
      seconds: Float64Array.from(seconds),
      unknowns: [{ body: 1, root: false, coordinates: Int32Array.of(0) }],
    },
    between: [],
    knots: seconds.map((second) => knotAt(second)),
    corrections: [],
    swings: [],
    findings: [],
    halved: [],
    under: null,
  };
}
