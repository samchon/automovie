import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryTolerance,
} from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { stagedFinding } from "../internal/staged-motion/stagedFinding";
import { acceptStaged } from "../internal/test/acceptStaged";
import { missStaged } from "../internal/test/missStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { AutoMovieKinematicsMeetingTime } from "./AutoMovieKinematicsMeetingTime";

type IAnswer = ReturnType<typeof AutoMovieKinematicsMeetingTime.find>;

/** Seconds between two readings of the search, a quarter of a picture of a film at 60 a second. */
const STEP = 1 / 240;

/** Read a target from its curve. Who goes there arrives with the given speed. */
const reading = (curve: IAutoMovieStagedCurve, recedes: number = 0): AutoMovieKinematicsMeetingTime.IReadTarget => (second) => {
  const place = new Float64Array(3);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, "right", place);
  return { success: true, value: { at: { x: place[0], y: place[1], z: place[2] }, recedes } };
};

describe("The first meeting with a moving target", (): void => {
  const goer: AutoMovieKinematicsMeetingTime.IGoer = {
    leaves: 0, at: { x: 0, y: 0, z: 0 }, start: 2, speed: 2, acceleration: 1000, braking: 1000, detour: 1, wants: null,
  };
  const find = (from: number, speed: number, wants: AutoMovieKinematicsMeetingTime.IGoer["wants"] = null): IAnswer =>
    AutoMovieKinematicsMeetingTime.find({
      target: reading({ kind: "place", width: 3, times: Float64Array.of(0, 20), coefficients: Float64Array.of(from, speed, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0) }, 2),
      goers: [{ ...goer, wants }], interval: { start: 0, end: 20 }, step: STEP, tolerance: 1e-4,
    });

  test.each([8, 16])("each of %i unresolved windows asks for its enclosure once", (count) => {
    const visited = new Set<string>();
    const answer = AutoMovieKinematicsMeetingTime.find({
      target: () => ({ success: true, value: { at: { x: 100, y: 0, z: 0 }, recedes: 2 } }),
      goers: [goer], interval: { start: 0, end: count }, step: 1, tolerance: 1e-4,
      cuts: Array.from({ length: count - 1 }, (_, i) => i + 1),
      enclose: (from, to) => {
        const span = `${from}/${to}`;
        assert.ok(!visited.has(span));
        visited.add(span);
        return null;
      },
    });
    assert.equal(answer.success, false);
    assert.equal(visited.size, 2 * count - 1);
  });

  test("the distance and both speeds give the second", (): void => {
    for (const [from, speed, second] of [[4, 0, 2], [6, -1, 2], [3, 1, 3]] as const) {
      const meeting = acceptStaged(find(from, speed));
      assert.ok(Math.abs(meeting.second - second) < 1e-3);
      assert.ok(Math.abs(meeting.at.x - (from + speed * second)) < 1e-2);
    }
  });

  test("one that wants more time meets it later", (): void => {
    // It wants 2 seconds for each metre, and the target comes nearer by 1 metre a second.
    const meeting = acceptStaged(find(6, -1, { distance: 1, seconds: 2, power: 1 }));
    assert.ok(Math.abs(meeting.second - 4) < 1e-3);
  });

  test("a target that is faster is never reached, and the distance is told", (): void => {
    const [error] = refuseStaged(find(5, 3));
    assert.equal(error?.kind, "missed");
    // It flees from the begin on, so the 5 m of the begin are the least that is left.
    assert.ok(Math.abs(Number(error.value) - 5) < 1e-4);
    assert.ok(error.reason.includes("5 m") && error.reason.includes("2 m/s"));
    assert.deepEqual(missStaged(find(5, 3)).value, { second: 0, at: { x: 5, y: 0, z: 0 } });
  });

  /** A target with an even speed, metres and metres per second in x and y, at which one arrives with a speed. */
  const even = (x: number, y: number, along: number, across: number, recedes: number = 0): AutoMovieKinematicsMeetingTime.IReadTarget =>
    reading({ kind: "place", width: 3, times: Float64Array.of(0, 20), coefficients: Float64Array.of(x, along, 0, 0, y, across, 0, 0, 0, 0, 0, 0) }, recedes);
  /** One that starts from rest. Only what is stated bounds it. */
  const plain = (own: Partial<AutoMovieKinematicsMeetingTime.IGoer>): AutoMovieKinematicsMeetingTime.IGoer =>
    ({ leaves: 0, at: { x: 0, y: 0, z: 0 }, start: 0, speed: null, acceleration: null, braking: null, detour: 1, wants: null, ...own });
  const meet = (target: AutoMovieKinematicsMeetingTime.IReadTarget, goers: readonly AutoMovieKinematicsMeetingTime.IGoer[], start = 0, tolerance = 1e-4): IAnswer =>
    AutoMovieKinematicsMeetingTime.find({ target, goers, interval: { start, end: 20 }, step: STEP, tolerance });
  const at = (second: number, target: AutoMovieKinematicsMeetingTime.IReadTarget, ...goers: readonly AutoMovieKinematicsMeetingTime.IGoer[]): void => {
    const found = acceptStaged(meet(target, goers)).second;
    assert.ok(Math.abs(found - second) < 1e-4, `${found} for ${second}`);
  };

  test("behind, across and against the limits of its speed", (): void => {
    at(5, even(20, 0, 2, 0, 6), plain({ start: 6, speed: 6 }));
    at(2 / Math.sqrt(0.75), even(0, 2, 0.5, 0), plain({ speed: 1 }));
    at((0.4 + Math.sqrt(20.16)) / 20, even(0.5, 0, 0.4, 0), plain({ acceleration: 40, braking: 40 }));
    // The target 0.1 m/s faster changes the second by the same formula, and nothing else is stated anew.
    at((0.5 + Math.sqrt(20.25)) / 20, even(0.5, 0, 0.5, 0), plain({ acceleration: 40, braking: 40 }));
    // From rest to 2 m/s at the contact takes 1 s and just the 1 m that there is.
    at(1, even(1, 0, 0, 0, 2), plain({ acceleration: 2, braking: 2 }));
    at(1.5, even(1, 0, 0, 0), plain({ speed: 1, detour: 1.5 }));
  });

  test("time tolerance at the deadline does not give a mover a head start", (): void => {
    const goers = [plain({ wants: { distance: 3, seconds: 1, power: 1 } })];
    const target = even(1, 0, 0, 0.04);
    const found = acceptStaged(meet(target, goers, 0, 0.001));
    // The target goes across the line of approach. Squaring its distance
    // gives 1 + (0.04 t)² = (3 t)².
    assert.ok(found.second > 1 / 3);
    assert.ok(Math.abs(found.second - 1 / Math.sqrt(9 - 0.04 * 0.04)) < 1e-8);
    const deadline = (end: number) => AutoMovieKinematicsMeetingTime.find({
      target: even(3, 0, 0, 0), goers, interval: { start: 0, end }, step: 0.25, tolerance: 0.001,
    });
    assert.equal(acceptStaged(deadline(0.9999)).second, 0.9999);
    assert.ok(!deadline(0.998).success);
  });

  test.each([1, 2])("standing reach in a %i second bracket inverts the active law directly", (end) => {
    for (const [gap, expected, overrides] of [
      [0.0025, 1 / 60, { acceleration: 36, braking: 36 }],
      [0.25, 0.625, { acceleration: 4, braking: 4, speed: 0.5 }],
      [0.25, 0.5, { speed: 2, wants: { distance: 1, seconds: 1, power: 0.5 } }],
      [0.125, 0.5, { speed: 0.5, detour: 2 }],
    ] as const) {
      let evaluations = 0;
      const mover = plain(overrides);
      const found = acceptStaged(AutoMovieKinematicsMeetingTime.find({
        standing: true, interval: { start: 0, end }, step: 1 / 30, tolerance: 1e-5,
        target: even(gap, 0, 0, 0),
        goers: [{ ...mover, get speed() { ++evaluations; return mover.speed; } }],
      }));
      assert.ok(Math.abs(found.second - expected) < 1e-14, String(found.second));
      assert.ok(evaluations <= 12, String(evaluations));
    }
  });

  test("a stationary gap closes on the acceleration curve within a frame", () => {
    const query = {
      target: even(0.0025, 0, 0, 0), standing: true,
      goers: [plain({ acceleration: 36, braking: 36 })],
      interval: { start: 0, end: 1 }, step: 1 / 30, tolerance: 0.001,
    };
    const found = acceptStaged(AutoMovieKinematicsMeetingTime.find(query));
    assert.ok(Math.abs(found.second - 1 / 60) < 1e-14, String(found.second));
  });

  test.each([64, 128])("a stationary gap over %i seconds takes a bounded number of readings", (duration) => {
    let reads = 0;
    let limits = 0;
    const target = even(3 * (duration - 1), 0, 0, 0);
    const query = {
      standing: true,
      target: (second: number) => { ++reads; return target(second); },
      goers: [1, 2].map((speed) => ({
        ...plain({ acceleration: speed, braking: speed }),
        get speed() { ++limits; return speed; },
      })),
      interval: { start: 0, end: duration + 1 }, step: 1 / 30, tolerance: 0.001,
    };
    const found = acceptStaged(AutoMovieKinematicsMeetingTime.find(query));
    assert.ok(Math.abs(found.second - duration) < 1e-12);
    assert.ok(reads <= 2 && limits <= 256, JSON.stringify({ reads, limits }));
    assert.ok(limits <= 32, JSON.stringify({ reads, limits }));
  });

  test("a constant gap after the opening keeps its own side and all readiness and wish boundaries", () => {
    const ask = (mover: AutoMovieKinematicsMeetingTime.IGoer, gap: number, recedes = 0) => {
      const query = {
        standing: true, interval: { start: 1, end: 4 }, step: 0.3, tolerance: 1e-5,
        goers: [mover], target: (second: number) => even(second === 1 ? 20 : gap, 0, 0, 0, recedes)(second),
      };
      return acceptStaged(AutoMovieKinematicsMeetingTime.find(query)).second;
    };
    assert.equal(ask(plain({ speed: 1 }), 1.125), 1.125);
    assert.equal(ask(plain({ acceleration: 1, braking: 1 }), 0.5, 2), 2);
    assert.equal(ask(plain({ speed: 1, wants: { distance: 1, seconds: 2, power: 0 } }), 0.5), 2);
    assert.equal(ask(plain({ speed: 1, wants: { distance: 1, seconds: 2, power: 0.5 } }), 2.25), 3);
  });

  test("a wish counts when the limits allow it", (): void => {
    const quick = { acceleration: 45, braking: 45 };
    at(1, even(1, 0, 0, 0), plain({ ...quick, wants: { distance: 1, seconds: 1, power: 0.25 } }));
    at(1.5, even(1, 0, 0, 0), plain({ ...quick, wants: { distance: 5, seconds: 1.5, power: 0 } }));
    at(2 / Math.sqrt(45), even(1, 0, 0, 0), plain({ ...quick, wants: { distance: 1, seconds: 0.1, power: 1 } }));
  });

  test("the deadline cannot start a waiting mover", () => {
    const reach = (leaves: number, x: number) => AutoMovieKinematicsMeetingTime.find({
      target: even(x, 0, 0, 0), goers: [plain({ speed: 1, leaves })],
      interval: { start: 0, end: 1 }, step: STEP, tolerance: 0.001,
    });
    for (const leaves of [1, 1.0001, 1.0005])
      for (const distance of [0.0001, 0.0004])
        assert.equal(refuseStaged(reach(leaves, distance))[0]!.kind, "missed");
    assert.equal(acceptStaged(reach(0, 1.0002)).second, 1);
    assert.equal(refuseStaged(reach(0, 1.0003))[0]!.kind, "missed");
  });

  test("a step smaller than the spacing of readings stops at the first lost increment", () => {
    const read = even(3, 0, 0, 0);
    const sampled: number[] = [];
    const answer = missStaged(AutoMovieKinematicsMeetingTime.find({
      target: (second) => {
        sampled.push(second);
        assert.equal(sampled.length, 1);
        return read(second);
      },
      goers: [plain({ speed: 1, leaves: 1 })],
      interval: { start: 1, end: 2 }, step: Number.EPSILON / 4, tolerance: 0,
    }));
    assert.deepEqual(sampled, [1]);
    assert.equal(answer.value?.second, 1);
    assert.equal(answer.errors[0]!.kind, "range");
  });

  test("two that go to each other share the way between them", (): void => {
    const [slow, fast] = [plain({ speed: 1 }), plain({ speed: 2 })];
    at(1, even(3, 0, 0, 0), slow, fast);
    at(4 / 3, even(3, 0, 0, 0), slow, { ...fast, leaves: 0.5 });
    at(4 / 3, even(3, 0, 0, 0), { ...fast, leaves: 0.5 }, slow);
    // Before the second leaves, the first has covered the way alone, though the second needs time to get its speed.
    at(0.4, even(0.4, 0, 0, 0, 1), slow, plain({ leaves: 0.5, acceleration: 1, braking: 1 }));
  });

  test("where the target cannot be read there is no meeting, and the reader tells why", (): void => {
    const known = even(6, 0, 0, 0);
    const lost = refuseStaged(meet(even(1, 0, 0, 0), [plain({ speed: 1, leaves: 21 })]))[0]!;
    const answer = missStaged(meet((second) => (second < 1 ? known(second) : { success: false, value: null, errors: [lost] }), [plain({ speed: 1 })]));
    assert.deepEqual([answer.value, answer.errors], [null, [lost]]);
  });

  test("a meeting does not count before the interval, and one without any limit is met at once", (): void => {
    assert.ok(Math.abs(acceptStaged(meet(even(1, 0, 0, 0), [plain({ speed: 1 })], 3)).second - 3) < 1e-3);
    const free = meet(even(1, 0, 0, 0), [plain({ leaves: 2 })]);
    assert.deepEqual(refuseStaged(free).map(({ kind }) => kind), ["missing"]);
    assert.deepEqual(missStaged(free).value, { second: 2, at: { x: 1, y: 0, z: 0 } });
    const late = meet(even(1, 0, 0, 0), [plain({ speed: 1, leaves: 21 })]);
    const [missed] = refuseStaged(late);
    assert.equal(missed.kind, "missed");
    assert.ok(missed.reason.includes("21 s"));
    assert.deepEqual(missStaged(late).value, { second: 20, at: { x: 1, y: 0, z: 0 } });
  });

  test("lengths a thousand times larger give the same seconds", (): void => {
    const large = acceptStaged(meet(even(500, 0, 400, 0), [plain({ acceleration: 40000, braking: 40000 })])).second;
    assert.ok(Math.abs(large - (0.4 + Math.sqrt(20.16)) / 20) < 1e-4);
  });

  test("the first meeting can fall before or after a turn, or outside the interval", (): void => {
    // Leave at 1/4 s and gain and lose 1 m/s in 1/4 s each. From 3/4 s
    // onward the available distance is t - 1/2. Until then it is at most 1/4 m.
    const chase = (from: number, direction: number) => AutoMovieKinematicsMeetingTime.find({
      goers: [plain({ speed: 1, leaves: 0.25, acceleration: 4, braking: 4 })],
      interval: { start: 0, end: 4 }, step: 0.125, tolerance: 0,
      target: reading({
        kind: "place", width: 3, times: Float64Array.of(0, 1, 4),
        coefficients: Float64Array.of(
          from, direction, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          from + direction, -direction, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        ),
      }),
    });
    // Each first crossing lies strictly between two readings. The target
    // approaches along x = 17/16 - t or comes back along x = 49/16 - t.
    for (const [direction, second] of [[-1, 25 / 32], [1, 57 / 32]] as const)
      assert.deepEqual(acceptStaged(chase(17 / 16, direction)),
        { second, at: { x: second - 0.5, y: 0, z: 0 } });
    // At the last second the target is still 5 m away and the mover has 3.5 m.
    const missed = missStaged(chase(7, 1));
    assert.deepEqual(missed.value, { second: 4, at: { x: 5, y: 0, z: 0 } });
    assert.deepEqual(missed.errors.map(({ kind, value }) => [kind, value]), [["missed", 1.5]]);
  });

  test("a cubic target comes within reach for one millisecond or misses at its nearest point", () => {
    // From 3/4 s onwards the mover covers t - 1/2 metres. At the target
    // the two coordinates are in the ratio 3:4, so the distance left is
    // (t - 2)^2 (192 + 32t) + offset. Its only minimum in [0, 4] is at 2.
    const chase = (offset: number) => {
      const coefficients = [0, 1, 2, 3].flatMap((time) => {
        const d = time - 2;
        const radius = [
          time - 0.5 + d * d * (256 + 32 * d) + offset,
          1 + 512 * d + 96 * d * d, 256 + 96 * d, 32,
        ];
        return [...radius.map((x) => x * 0.6), ...radius.map((x) => x * 0.8), 0, 0, 0, 0];
      });
      return AutoMovieKinematicsMeetingTime.find({
        target: reading({
          kind: "place", width: 3, times: Float64Array.of(0, 1, 2, 3, 4),
          coefficients: Float64Array.from(coefficients),
        }),
        goers: [plain({ leaves: 0.25, speed: 1, acceleration: 4, braking: 4 })],
        interval: { start: 0, end: 4 }, step: 0.001, tolerance: 0.001,
      });
    };
    const { second, at } = acceptStaged(chase(-0.000064));
    assert.ok(second >= 1.998 && second <= 2.001);
    assert.ok(Math.abs(Math.sqrt(at.x * at.x + at.y * at.y) - (second - 0.5)) < 0.02);
    const miss = missStaged(chase(0.125));
    assert.ok(miss.value);
    assert.ok(Math.abs(miss.value.second - 2) < 1e-9);
    assert.equal(miss.errors[0]!.kind, "missed");
    assert.ok(Math.abs(Number(miss.errors[0]!.value) - 0.125) < 1e-4);
  });

  test("moving-target crossing refinement stops at tolerance/4 instead of 1e-12 while preserving feasibility and tighter controls", (): void => {
    // Strictly concave residual left(t) = 1.6 - t - 0.8 * t^4:
    // Because left''(t) < 0, linear secant interpolation lands strictly before t* (lowLeft > 0),
    // exercising the bracketed refinement loop over a 0.25 s step.
    const f = (t: number): number => 1.6 - t - 0.8 * t * t * t * t;
    let lo = 0;
    let hi = 2;
    for (let i = 0; i < 80; ++i) {
      const mid = (lo + hi) / 2;
      if (f(mid) > 0) lo = mid;
      else hi = mid;
    }
    const exactRoot = hi;
    const travelExtent = 1.6;
    const runCrossing = (tolerance: number) => {
      let reads = 0;
      const answer = AutoMovieKinematicsMeetingTime.find({
        target: (second) => {
          ++reads;
          const t2 = second * second;
          return {
            success: true,
            value: { at: { x: Math.max(0, 1.6 - 0.8 * t2 * t2), y: 0, z: 0 }, recedes: 0 },
          };
        },
        goers: [plain({ speed: 1 })],
        interval: { start: 0, end: 2 },
        step: 0.25,
        tolerance,
      });
      const met = acceptStaged(answer);
      const t2 = exactRoot * exactRoot;
      const exactAt = 1.6 - 0.8 * t2 * t2;
      const residual = met.at.x - met.second;
      return {
        second: met.second,
        at: met.at.x,
        withinPolicyPos: AutoMovieGeometryTolerance.withinPosition(
          met.at,
          { x: exactAt, y: 0, z: 0 },
          travelExtent,
        ),
        reads,
        timeErr: met.second - exactRoot,
        posErr: Math.abs(met.at.x - exactAt),
        residual,
      };
    };

    // Policy/standard tolerance (0.001 s): exact feasibility (residual <= 0), within tolerance/4,
    // meeting position well within 0.5% of travelExtent (0.008 m), and strictly fewer reads than tight control.
    const coarse = runCrossing(0.001);
    const tight = runCrossing(1e-7);
    assert.ok(coarse.residual <= 0, `returned time must be certified feasible, residual=${coarse.residual}`);
    assert.ok(coarse.timeErr >= -1e-12 && coarse.timeErr <= 0.001 / 4, `timeErr=${coarse.timeErr}`);
    assert.equal(coarse.withinPolicyPos, true);
    assert.ok(coarse.posErr <= 0.005 * travelExtent, `posErr=${coarse.posErr}`);
    assert.ok(tight.residual <= 0 && tight.timeErr >= -1e-12 && tight.timeErr <= 1e-7 / 4, `tight timeErr=${tight.timeErr}`);
    assert.ok(coarse.reads <= 16 && tight.reads <= 24, JSON.stringify({ coarseReads: coarse.reads, tightReads: tight.reads }));
    assert.ok(
      coarse.reads < tight.reads,
      `expected tolerance=0.001 reads (${coarse.reads}) < tight tolerance=1e-7 reads (${tight.reads})`,
    );

    // Above-limit / infeasible control: target stays strictly beyond max cover by 0.02 m (> 0.5% of travelExtent).
    // Verify nearest value, exact measured residual 0.02, certified vs undecided, and absolute read bounds.
    let missReads = 0;
    const unreachable = AutoMovieKinematicsMeetingTime.find({
      target: () => {
        ++missReads;
        return { success: true, value: { at: { x: 2.02, y: 0, z: 0 }, recedes: 0 } };
      },
      goers: [plain({ speed: 1 })],
      interval: { start: 0, end: 2 },
      step: 0.25,
      tolerance: 0.001,
    });
    assert.equal(unreachable.success, false);
    assert.deepEqual(unreachable.value, { second: 2, at: { x: 2.02, y: 0, z: 0 } });
    assert.equal(unreachable.errors[0]?.kind, "missed");
    assert.ok(Math.abs(Number(unreachable.errors[0]?.value) - 0.02) < 1e-12, String(unreachable.errors[0]?.value));
    assert.equal(missReads, 9);

    let undecidedReads = 0;
    const undecidedMiss = AutoMovieKinematicsMeetingTime.find({
      target: () => {
        ++undecidedReads;
        return { success: true, value: { at: { x: 2.02, y: 0, z: 0 }, recedes: 0 } };
      },
      goers: [plain({ speed: 1 })],
      interval: { start: 0, end: 2 },
      step: 0.25,
      tolerance: 0.001,
      certify: true,
    });
    assert.equal(undecidedMiss.success, false);
    assert.deepEqual(undecidedMiss.value, { second: 2, at: { x: 2.02, y: 0, z: 0 } });
    assert.equal(undecidedMiss.errors[0]?.kind, "undecided");
    assert.ok(Math.abs(Number(undecidedMiss.errors[0]?.value) - 0.02) < 1e-12, String(undecidedMiss.errors[0]?.value));
    assert.equal(undecidedReads, 9);

    let certifiedReads = 0;
    const certifiedMiss = AutoMovieKinematicsMeetingTime.find({
      target: () => {
        ++certifiedReads;
        return { success: true, value: { at: { x: 2.02, y: 0, z: 0 }, recedes: 0 } };
      },
      goers: [plain({ speed: 1 })],
      interval: { start: 0, end: 2 },
      step: 0.25,
      tolerance: 0.001,
      certify: true,
      enclose: () => 2.02,
    });
    assert.equal(certifiedMiss.success, false);
    assert.deepEqual(certifiedMiss.value, { second: 2, at: { x: 2.02, y: 0, z: 0 } });
    assert.equal(certifiedMiss.errors[0]?.kind, "missed");
    assert.ok(Math.abs(Number(certifiedMiss.errors[0]?.value) - 0.02) < 1e-12, String(certifiedMiss.errors[0]?.value));
    assert.equal(certifiedReads, 2);
  });

  test("refines convex moving-target crossings within tolerance/4 while distinguishing sampled bracket from global certification", (): void => {
    // Convex counterexample: plain speed 1, recedes 0, x(t) = (1 - t)^2, step = 1 over [0, 1].
    // Linear secant lands at t = 0.5 (feasible, residual = -0.25), while the exact earliest crossing
    // is (3 - sqrt(5)) / 2 ≈ 0.38196601125.
    const exactRoot = (3 - Math.sqrt(5)) / 2;
    const exactAt = (1 - exactRoot) * (1 - exactRoot);
    const runConvex = (tolerance: number) => {
      let reads = 0;
      const answer = AutoMovieKinematicsMeetingTime.find({
        target: (second) => {
          ++reads;
          const d = 1 - second;
          return { success: true, value: { at: { x: d * d, y: 0, z: 0 }, recedes: 0 } };
        },
        goers: [plain({ speed: 1 })],
        interval: { start: 0, end: 1 },
        step: 1,
        tolerance,
      });
      const met = acceptStaged(answer);
      const residual = met.at.x - met.second;
      return {
        second: met.second,
        at: met.at.x,
        withinPolicyPos: AutoMovieGeometryTolerance.withinPosition(
          met.at,
          { x: exactAt, y: 0, z: 0 },
          1.0,
        ),
        reads,
        timeErr: met.second - exactRoot,
        posErr: Math.abs(met.at.x - exactAt),
        residual,
      };
    };

    const coarse = runConvex(0.001);
    const tight = runConvex(1e-12);
    assert.ok(coarse.residual <= 0, `expected feasible convex root, residual=${coarse.residual}`);
    assert.ok(coarse.timeErr >= -1e-12 && coarse.timeErr <= 0.001 / 4, `convex timeErr=${coarse.timeErr}`);
    assert.equal(coarse.withinPolicyPos, true);
    assert.ok(coarse.posErr <= 0.005 * 1.0, `convex posErr=${coarse.posErr}`);
    assert.ok(tight.residual <= 0 && tight.timeErr >= -1e-12 && tight.timeErr <= 1e-11, `tight convex timeErr=${tight.timeErr}`);
    assert.ok(coarse.reads <= 12 && tight.reads <= 18, JSON.stringify({ coarseReads: coarse.reads, tightReads: tight.reads }));
    assert.ok(coarse.reads < tight.reads, `expected coarse reads (${coarse.reads}) < tight reads (${tight.reads})`);

    // Distinguish first-sampled bracket from globally certified first contact:
    // x(t) = 0.2 + 4 * (t - 0.5)^2 is unreachable at t = 0 (1.2 > 0) and t = 1 (1.2 > 1),
    // yet dips below speed-1 reach at t = 0.5 (0.2 < 0.5). With step = 1 and certify: true without enclose,
    // the search reports undecided rather than falsely certifying a miss; with step = 0.5 it brackets the crossing.
    const dipTarget: AutoMovieKinematicsMeetingTime.IReadTarget = (second) => {
      const d = second - 0.5;
      return { success: true, value: { at: { x: 0.2 + 4 * d * d, y: 0, z: 0 }, recedes: 0 } };
    };
    const coarseDip = AutoMovieKinematicsMeetingTime.find({
      target: dipTarget,
      goers: [plain({ speed: 1 })],
      interval: { start: 0, end: 1 },
      step: 1,
      tolerance: 0.001,
      certify: true,
    });
    assert.equal(coarseDip.success, false);
    assert.equal(coarseDip.errors[0]?.kind, "undecided");
    const bracketedDip = acceptStaged(AutoMovieKinematicsMeetingTime.find({
      target: dipTarget,
      goers: [plain({ speed: 1 })],
      interval: { start: 0, end: 1 },
      step: 0.5,
      tolerance: 0.001,
    }));
    assert.ok(bracketedDip.second > 0 && bracketedDip.second < 0.5, String(bracketedDip.second));
    assert.ok(bracketedDip.at.x - bracketedDip.second <= 0);
  });

  test("preserves ordered target warnings on success and error, and returns the feasible bracket endpoint when an interior probe fails", (): void => {
    const makeFinding = (kind: "range" | "missing", tag: string) =>
      stagedFinding("target.read", {
        kind,
        value: tag,
        expected: "a readable target",
        reason: `diagnostic ${tag}`,
        fix: "fix target",
      });

    // 1. Warnings are preserved in exact call order on success (including refinement probes).
    const seenSuccess: number[] = [];
    const okWithWarnings = AutoMovieKinematicsMeetingTime.find({
      target: (second) => {
        seenSuccess.push(second);
        const d = 1 - second;
        return {
          success: true,
          value: { at: { x: d * d, y: 0, z: 0 }, recedes: 0 },
          warnings: [makeFinding("range", `ok@${seenSuccess.length}`)],
        };
      },
      goers: [plain({ speed: 1 })],
      interval: { start: 0, end: 1 },
      step: 1,
      tolerance: 0.001,
    });
    assert.equal(okWithWarnings.success, true);
    assert.deepEqual(
      okWithWarnings.warnings?.map(({ value }) => value),
      seenSuccess.map((_, i) => `ok@${i + 1}`),
    );

    // 2. Warnings are preserved in exact call order on a missed target error.
    let missCalls = 0;
    const missWithWarnings = AutoMovieKinematicsMeetingTime.find({
      target: () => {
        ++missCalls;
        return {
          success: true,
          value: { at: { x: 5, y: 0, z: 0 }, recedes: 0 },
          warnings: [makeFinding("range", `miss@${missCalls}`)],
        };
      },
      goers: [plain({ speed: 1 })],
      interval: { start: 0, end: 1 },
      step: 0.5,
      tolerance: 0.001,
    });
    assert.equal(missWithWarnings.success, false);
    assert.equal(missWithWarnings.errors[0]?.kind, "missed");
    assert.deepEqual(
      missWithWarnings.warnings?.map(({ value }) => value),
      ["miss@1", "miss@2", "miss@3"],
    );

    // 3. Bracket endpoints [0, 1] are readable (with warnings), while the interpolated interior probe fails:
    // must return the feasible high endpoint (t = 1), exact ordered errors (reader error + undecided), and all warnings.
    const interiorErr = makeFinding("missing", "interior-fail");
    const interiorWarn = makeFinding("range", "w-interior");
    const interiorFailed = AutoMovieKinematicsMeetingTime.find({
      target: (second) => {
        if (second === 0)
          return { success: true, value: { at: { x: 1, y: 0, z: 0 }, recedes: 0 }, warnings: [makeFinding("range", "w-0")] };
        if (second === 1)
          return { success: true, value: { at: { x: 0, y: 0, z: 0 }, recedes: 0 }, warnings: [makeFinding("range", "w-1")] };
        return { success: false, value: null, errors: [interiorErr], warnings: [interiorWarn] };
      },
      goers: [plain({ speed: 1 })],
      interval: { start: 0, end: 1 },
      step: 1,
      tolerance: 0.001,
    });
    assert.equal(interiorFailed.success, false);
    assert.deepEqual(interiorFailed.value, { second: 1, at: { x: 0, y: 0, z: 0 } });
    assert.equal(interiorFailed.errors.length, 2);
    assert.deepEqual(interiorFailed.errors[0], interiorErr);
    assert.equal(interiorFailed.errors[1]?.kind, "undecided");
    assert.deepEqual(interiorFailed.errors[1]?.value, [0, 1]);
    assert.deepEqual(interiorFailed.warnings?.map(({ value }) => value), ["w-0", "w-1", "w-interior"]);

    // 4. Tighter feasible endpoint from first convex secant (t = 0.5) is returned when a later refinement probe fails.
    const refineErr = makeFinding("missing", "refine-fail");
    const refineFailed = AutoMovieKinematicsMeetingTime.find({
      target: (second) => {
        if (second === 0 || second === 1 || second === 0.5) {
          const d = 1 - second;
          return {
            success: true,
            value: { at: { x: d * d, y: 0, z: 0 }, recedes: 0 },
            warnings: [makeFinding("range", `w-${second}`)],
          };
        }
        return { success: false, value: null, errors: [refineErr], warnings: [makeFinding("range", "w-probe")] };
      },
      goers: [plain({ speed: 1 })],
      interval: { start: 0, end: 1 },
      step: 1,
      tolerance: 0.001,
    });
    assert.equal(refineFailed.success, false);
    assert.deepEqual(refineFailed.value, { second: 0.5, at: { x: 0.25, y: 0, z: 0 } });
    assert.equal(refineFailed.errors.length, 2);
    assert.deepEqual(refineFailed.errors[0], refineErr);
    assert.equal(refineFailed.errors[1]?.kind, "undecided");
    assert.deepEqual(refineFailed.errors[1]?.value, [0, 0.5]);
    assert.deepEqual(refineFailed.warnings?.map(({ value }) => value), ["w-0", "w-1", "w-0.5", "w-probe"]);

    // 5. Contrast with an unreadable opening: no usable value exists, so value is null alongside errors and warnings.
    const openingErr = makeFinding("missing", "opening-fail");
    const openingWarn = makeFinding("range", "w-opening");
    const unreadableOpening = AutoMovieKinematicsMeetingTime.find({
      target: () => ({ success: false, value: null, errors: [openingErr], warnings: [openingWarn] }),
      goers: [plain({ speed: 1 })],
      interval: { start: 0, end: 1 },
      step: 1,
      tolerance: 0.001,
    });
    assert.equal(unreadableOpening.success, false);
    assert.equal(unreadableOpening.value, null);
    assert.deepEqual(unreadableOpening.errors, [openingErr]);
    assert.deepEqual(unreadableOpening.warnings, [openingWarn]);
  });

  test("earliest meeting across the #9185 acceleration-change target and ordered findings", (): void => {
    const radius = 1 / 64;
    const target = (offset: number): AutoMovieKinematicsMeetingTime.IReadTarget => (second) => {
      const d = second - radius;
      return { success: true, value: { at: { x: second + d * d + offset, y: 0, z: 0 }, recedes: 0 } };
    };
    const lowerBound = (offset: number) => (from: number, _to: number): number => {
      // Distance is t + (t - 1/64)^2 + offset, rising on [0, 1/30], so its minimum is at `from`.
      const d = from - radius;
      return from + d * d + offset;
    };
    const ask = (offset: number, step: number, extra: Partial<AutoMovieKinematicsMeetingTime.IProps> = {}) =>
      AutoMovieKinematicsMeetingTime.find({
        target: target(offset), goers: [plain({ speed: 1 })],
        interval: { start: 0, end: 1 / 30 }, step, tolerance: 1e-4,
        certify: true, enclose: lowerBound(offset), ...extra,
      });
    // c = -1/16384 has two positive roots 1/128 and 3/128; the first entry wins, never the exit.
    const entry = acceptStaged(ask(-1 / 16384, 1 / 64));
    assert.ok(Math.abs(entry.second - 1 / 128) <= 1e-4, `first entry ${entry.second}`);
    assert.ok(entry.at.x - entry.second <= 1e-9);
    // c = 0 touches at 1/64 when that root is sampled, and cannot be reported as a proven miss when
    // refinement exhausts its probes without reaching it.
    const tangent = acceptStaged(ask(0, 1 / 64));
    assert.ok(Math.abs(tangent.second - 1 / 64) <= 1e-4, `tangent ${tangent.second}`);
    // Deliberately exhausted unsplit tangent: with the available distance enclosure the
    // probes cannot certify the touch, so it stays undecided and is never a proven miss.
    const unsplit = ask(0, 1 / 30);
    assert.equal(unsplit.success, false);
    assert.ok(unsplit.errors.some(({ kind }) => kind === "undecided"));
    assert.ok(unsplit.errors.every(({ kind }) => kind !== "missed"));
    const unproven = ask(0, 1 / 30, { enclose: undefined });
    assert.equal(unproven.success, false);
    assert.ok(unproven.errors.some(({ kind }) => kind === "undecided"));
    assert.ok(unproven.errors.every(({ kind }) => kind !== "missed"));
    // c = +1/16384 has a positive minimum 1/16384 at 1/64; probe exhaustion reports undecided
    // with that nearest residual, while a far target certified by the enclosure reports missed.
    const positive = ask(1 / 16384, 1 / 64);
    assert.equal(positive.success, false);
    assert.equal(positive.errors[0]?.kind, "undecided");
    assert.ok(positive.value !== null);
    assert.ok(Math.abs(Number(positive.errors[0]?.value) - 1 / 16384) <= 1e-9);
    assert.ok(Math.abs(positive.value.second - 1 / 64) <= 1e-9);
    const far = ask(1, 1 / 64);
    assert.equal(far.success, false);
    assert.equal(far.errors[0]?.kind, "missed");
    assert.ok(far.value !== null);
    assert.ok(Number(far.errors[0]?.value) >= 1 && Number(far.errors[0]?.value) <= 1 + 1 / 4096);
  });

  test("a stationary arrival spends both ramps and cruises only beyond two metres", () => {
    // With acceleration and braking 2, the speed triangle has height t until the cap.
    for (const [x, expected] of [[0.5, 1], [1.5, Math.sqrt(3)], [2, 2], [3, 2.5]] as const) {
      const met = acceptStaged(AutoMovieKinematicsMeetingTime.find({
        target: () => ({ success: true, value: { at: { x, y: 0, z: 0 }, recedes: 0 } }),
        goers: [plain({ start: 0, speed: 2, acceleration: 2, braking: 2 })],
        interval: { start: 0, end: 3 }, step: 1 / 60, tolerance: 1e-5,
      }));
      assert.deepEqual(met.at, { x, y: 0, z: 0 });
      assert.ok(Math.abs(met.second - expected) <= 1e-5);
      const peak = Math.min(2, met.second);
      const ramp = peak / 2;
      assert.ok(x <= peak * (met.second - ramp) + 1e-9);
    }
    // Accelerate for one second then brake for half a second to match the
    // target's 1 m/s. The two distances are 1 and 0.75 metres.
    const moving = acceptStaged(meet(even(0.25, 0, 1, 0, 1),
      [plain({ speed: 2, acceleration: 2, braking: 2 })], 0, 1e-5));
    assert.ok(Math.abs(moving.second - 1.5) <= 1e-5);
    assert.ok(Math.abs(moving.at.x - 1.75) <= 1e-5);
    assert.ok(Math.abs(2 - 2 * (moving.second - 1) - 1) <= 2e-5);
  });

  test("acceleration-to-cap roots and two-horizon stationary misses keep ordered evidence", (): void => {
    const stationary = (x: number): AutoMovieKinematicsMeetingTime.IReadTarget => () => ({
      success: true, value: { at: { x, y: 0, z: 0 }, recedes: 0 },
    });
    // With unrestricted braking the distance is t² until the cap, then 2t−1.
    // At braking 2 the zero-speed arrival consumes the other half of the triangle.
    for (const [distance, braking, expected] of [
      [0.5, null, Math.sqrt(0.5)], [1.5, null, 1.25],
      [0.5, 2, 1], [1.5, 2, Math.sqrt(3)],
    ] as const) {
      const result = AutoMovieKinematicsMeetingTime.find({
        target: stationary(distance),
        goers: [plain({ speed: 2, acceleration: 2, braking })],
        interval: { start: 0, end: 3 }, step: 1 / 60, tolerance: 1e-5,
      });
      const met = acceptStaged(result);
      assert.ok(Math.abs(met.second - expected) <= 1e-4, `root ${met.second} vs ${expected}`);
      assert.equal(met.at.x, distance);
      if (braking === 2) assert.ok(met.at.x <= met.second + 1e-9);
      else assert.ok(met.at.x <= (met.second <= 1 ? met.second ** 2 : 2 * met.second - 1) + 1e-9);
      assert.equal(result.success, true);
      assert.equal(result.warnings?.length ?? 0, 0);
    }
    // A blocked first candidate (wish) moves the feasible second later.
    const blocked = acceptStaged(AutoMovieKinematicsMeetingTime.find({
      target: stationary(1), goers: [plain({ speed: 1, wants: { distance: 1, seconds: 2, power: 0 } })],
      interval: { start: 0, end: 4 }, step: 1 / 60, tolerance: 1e-4,
    }));
    assert.ok(Math.abs(blocked.second - 2) <= 1e-4);
    // Stationary miss over two horizons with certified exclusion and a bounded read count.
    for (const horizon of [1, 2]) {
      let targetReads = 0;
      const target = stationary(3);
      const result = AutoMovieKinematicsMeetingTime.find({
        standing: true, certify: true, enclose: () => 3,
        target: (second) => { ++targetReads; return target(second); },
        goers: [plain({ speed: 1 })],
        interval: { start: 0, end: horizon }, step: 1 / 30, tolerance: 1e-4,
      });
      assert.equal(result.success, false);
      assert.equal(result.errors[0]?.kind, "missed");
      assert.ok(Math.abs(Number(result.errors[0]?.value) - (3 - horizon)) <= 1e-9);
      assert.ok(targetReads <= 2, `targetReads=${targetReads}`);
    }
  });

  test("earliest meeting honors speed caps, zero duration, detours and delayed wishes", (): void => {
    const stationary = (x: number): AutoMovieKinematicsMeetingTime.IReadTarget => () => ({
      success: true, value: { at: { x, y: 0, z: 0 }, recedes: 0 },
    });
    const find = (props: Partial<AutoMovieKinematicsMeetingTime.IProps>): IAnswer =>
      AutoMovieKinematicsMeetingTime.find({
        target: stationary(1), goers: [plain({ speed: 1 })],
        interval: { start: 0, end: 10 }, step: 1 / 240, tolerance: 1e-4, ...props,
      });
    // Speed cap 0.5 covers 1 m only at 2 s.
    assert.ok(Math.abs(acceptStaged(find({ goers: [plain({ speed: 0.5 })] })).second - 2) <= 1e-4);
    // A zero-duration interval at the goer's position meets immediately.
    assert.equal(acceptStaged(find({
      target: stationary(0), interval: { start: 1, end: 1 },
    })).second, 1);
    // Detour 2 halves the straight-line reach: 2 m at 1 m/s takes 4 s.
    assert.ok(Math.abs(acceptStaged(find({
      target: stationary(2), goers: [plain({ speed: 1, detour: 2 })],
    })).second - 4) <= 1e-4);
    // A wish that disallows the first candidate delays the meeting to 2 s.
    assert.ok(Math.abs(acceptStaged(find({
      goers: [plain({ speed: 1, wants: { distance: 1, seconds: 2, power: 0 } })],
    })).second - 2) <= 1e-4);
  });

  test("mixed enclosures with a cut and a target acceleration change keep both sides", (): void => {
    const reads: number[] = [];
    const calls: (readonly [number, number])[] = [];
    const answer = AutoMovieKinematicsMeetingTime.find({
      target: (second) => {
        reads.push(second);
        const x = second <= 0.5 ? 1 - 0.5 * second : 0.75 - (second - 0.5);
        return { success: true, value: { at: { x, y: 0, z: 0 }, recedes: 0 } };
      },
      goers: [plain({ speed: 1 })],
      interval: { start: 0, end: 1 }, step: 1, tolerance: 1e-4, cuts: [0.5], certify: true,
      enclose: (from, to) => {
        calls.push([from, to]);
        if (from < 0.5) return null;
        // x(t) = 1.25 - t on [0.5, 1], so its minimum distance on [from, to] is 1.25 - to.
        return 1.25 - to;
      },
    });
    const met = acceptStaged(answer);
    assert.ok(Math.abs(met.second - 0.625) <= 1e-4, `root ${met.second}`);
    assert.ok(met.at.x <= met.second + 1e-9);
    assert.ok(reads.some((second) => second < 0.5) && reads.some((second) => second > 0.5));
    assert.equal(new Set(calls.map(([from, to]) => `${from}/${to}`)).size, calls.length);
  });

  test("enclose handles mixed null and certified spans across cuts without duplicate checks and preserves restore parity", (): void => {
    const encloseCalls: (readonly [number, number])[] = [];
    const targetReads: number[] = [];
    const run = (boundSecondHalf: number | null) => AutoMovieKinematicsMeetingTime.find({
      target: (second) => {
        targetReads.push(second);
        return { success: true, value: { at: { x: 3.0, y: 0, z: 0 }, recedes: 0 } };
      },
      goers: [plain({ speed: 1 })],
      interval: { start: 0, end: 2 },
      cuts: [1],
      step: 0.5,
      tolerance: 0.001,
      certify: true,
      enclose: (from, to) => {
        encloseCalls.push([from, to]);
        if (from >= 1) return boundSecondHalf;
        return null;
      },
    });
    const mixed = run(3.0);
    assert.equal(mixed.success, false);
    assert.equal(mixed.errors[0]?.kind, "undecided");
    // Certified second half [1, 2] skips interior step at 1.5.
    assert.equal(targetReads.includes(1.5), false);
    assert.ok(encloseCalls.length > 0);
    // Edit and restore parity against fresh call.
    const edited = run(null);
    assert.equal(edited.success, false);
    targetReads.length = 0;
    const restored = run(3.0);
    assert.deepEqual(restored, mixed);
  });
});
