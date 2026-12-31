import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMeasured,
  IAutoMovieMotionInterval,
  IAutoMovieStagingMeasure,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { measureMotion } from "../internal/motion-measuring/measureMotion";
import { GROUND_RIG } from "../internal/test/GROUND_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { askBoom } from "../internal/test/askBoom";
import { drawWheel } from "../internal/test/drawWheel";
import { playStated } from "../internal/test/playStated";
import { refuseStaged } from "../internal/test/refuseStaged";
import { atMoment } from "../internal/test/trial/atMoment";
import { createBlockRig } from "../internal/test/trial/createBlockRig";
import { writeBoom } from "../internal/test/writeBoom";
import { AutoMovieKinematicsMotionMeasuring } from "./AutoMovieKinematicsMotionMeasuring";

describe("A measure of a motion", (): void => {
  const angle: IAutoMovieStagingMeasure = { type: "coordinate", coordinate: { body: "excavator", of: "boom" } };
  const measure = (measured: IAutoMovieStagingMeasure, interval: IAutoMovieMotionInterval, question: AutoMovieKinematicsMotionMeasuring.IQuestion | null = null): IAutoMovieMeasured => {
    const { staging, schedule, motion } = writeBoom(30);
    return acceptStaged(measureMotion({
      staging, schedule, motion, interval, question, measure: 0, side: interval.start === motion.interval.end ? "left" : "right", resolution: 0.1,
      statement: askBoom(staging, { type: "within", measure: measured, within: { most: 0 }, tolerance: 0.1 }),
    }));
  };

  test("the highest value between two knots is inside the bounds", (): void => {
    const { unit, spans } = measure(angle, { start: 0, end: 6 });
    assert.equal(unit, "deg");
    const known = spans.filter((span) => span.type === "known");
    assert.equal(known.length, spans.length);
    const most: number = Math.max(...known.map((span) => span.most));
    assert.ok(most >= 30 && most <= 30.1);
    spans.forEach((span, index) => assert.equal(span.interval.start, spans[index - 1]?.interval.end ?? 0));
    assert.equal(spans.at(-1)?.interval.end, 6);
  });

  test("a question ends where its answer is known", (): void => {
    const all: number = measure(angle, { start: 0, end: 6 }).spans.length;
    const asked: number = measure(angle, { start: 0, end: 6 }, { within: { most: 90 }, tolerance: 0 }).spans.length;
    assert.ok(asked <= all && asked === 1);
  });

  test("its curve follows the coordinate, and what has none is told", (): void => {
    const { staging, schedule, motion } = writeBoom(30);
    const trace = (measured: IAutoMovieStagingMeasure, interval: IAutoMovieMotionInterval, number: number = 0) => AutoMovieKinematicsMotionMeasuring.trace({
      staging, schedule, motion, interval, measure: number, tolerance: 0.01,
      statement: askBoom(staging, { type: "within", measure: measured, within: { most: 0 }, tolerance: 0.1 }),
    });
    const { unit, values, error } = acceptStaged(trace(angle, { start: 0, end: 6 }));
    assert.equal(unit, "deg");
    assert.ok(error < 1e-9);
    for (const second of [0, 0.7, 2, 4.4, 6]) {
      const [span] = measure(angle, { start: second, end: second }).spans;
      const value: Float64Array = new Float64Array(1);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(values, second, "right", value);
      assert.ok(span?.type === "known" && Math.abs(value[0]! - span.first) < 1e-9);
    }
    const beyond = trace(angle, { start: 4, end: 9 });
    assert.deepEqual([refuseStaged(beyond).map(({ kind }) => kind), beyond.value?.values.times.at(-1)], [["range"], 6]);
    for (const [none, kind] of [
      [trace(angle, { start: 2, end: 2 }), "range"], [trace(angle, { start: 0, end: 6 }, 5), "reference"],
      [trace({ type: "effort", coordinate: { body: "excavator", of: "slew" } }, { start: 0, end: 6 }), "missing"],
    ] as const) assert.deepEqual([refuseStaged(none).map((one) => one.kind), none.value], [[kind], null]);
  });

  test("keeps the curve when the time resolution prevents the requested trace accuracy", (): void => {
    const { staging: base, schedule, motion } = writeBoom(30);
    const staging = {
      ...base,
      staging: { ...base.staging, tolerance: { ...base.staging.tolerance, time: 6 } },
    };
    const statement = askBoom(staging, {
      type: "within",
      measure: {
        type: "distance",
        from: { type: "world" },
        to: { type: "body", body: "excavator", frame: "teeth" },
        along: { x: 0, y: 1, z: 0 },
      },
      within: { most: 0 },
      tolerance: 0.1,
    });
    const trace = (tolerance: number) => AutoMovieKinematicsMotionMeasuring.trace({
      staging, schedule, motion, interval: { start: 0, end: 6 }, measure: 0, tolerance, statement,
    });
    const strict = trace(0.01);
    assert.ok(strict.success && strict.value.error > 0.01);
    assert.deepEqual(strict.warnings?.map(({ kind, segments, severity, value }) =>
      [kind, segments, severity, value]), [["missed", ["tolerance"], "warning", strict.value.error]]);
    const loose = trace(10);
    assert.ok(loose.success);
    assert.deepEqual(loose.value, strict.value);
    assert.equal(loose.warnings?.length ?? 0, 0);
  });

  test("one instant has one value, and so has its rate", (): void => {
    const [value] = measure(angle, { start: 2, end: 2 }).spans;
    assert.ok(value?.type === "known" && Math.abs(value.first - (-20 + 200 / 3 - 200 / 9)) < 1e-9);
    const [rate] = measure({ type: "rate", of: angle }, { start: 0, end: 0 }).spans;
    assert.ok(rate?.type === "known" && Math.abs(rate.first - 100 / 3) < 1e-9);
  });

  test("a question outside of what the motion and the statement have is answered as near as it goes", (): void => {
    const { staging, schedule, motion } = writeBoom(30);
    const ask = (
      more: Partial<AutoMovieKinematicsMotionMeasuring.IProps>, measured: IAutoMovieStagingMeasure = angle,
    ): ReturnType<typeof measureMotion> => measureMotion({
      staging, schedule, motion, interval: { start: 0, end: 6 }, question: null, measure: 0, side: "right", resolution: 0.1,
      statement: askBoom(staging, { type: "within", measure: measured, within: { most: 0 }, tolerance: 0.1 }), ...more,
    });
    for (const [interval, near] of [[{ start: -2, end: 3 }, { start: 0, end: 3 }], [{ start: 4, end: 2 }, { start: 2, end: 4 }], [{ start: 8, end: 9 }, { start: 6, end: 6 }]] as const) {
      const answer = ask({ interval });
      assert.deepEqual(refuseStaged(answer).map(({ kind, segments }) => [kind, segments[0]]), [["range", "interval"]]);
      assert.deepEqual(answer.value, ask({ interval: near }).value);
    }
    const rough = ask({ resolution: 0 });
    assert.deepEqual(refuseStaged(rough).map(({ kind }) => kind), ["range"]);
    assert.equal(rough.value?.spans.at(-1)?.interval.end, 6);
    const curved = ask({ question: { within: { most: { type: "keys", keys: [] } as never }, tolerance: 0 } });
    assert.deepEqual(refuseStaged(curved).map(({ kind }) => kind), ["unsupported"]);
    assert.deepEqual(curved.value, ask({}).value);
    // Inject the unsupported third rate after resolution, which already refuses it.
    const resolved = askBoom(staging, { type: "within", measure: angle, within: { most: 0 }, tolerance: 0.1 });
    const { statement } = resolved;
    assert.ok(statement.type === "condition" && statement.that.type === "within");
    const third = ask({ statement: {
      ...resolved,
      statement: { ...statement, that: { ...statement.that, measure: {
        type: "rate", of: { type: "rate", of: { type: "rate", of: statement.that.measure } },
      } } },
    } });
    assert.equal(refuseStaged(third)[0]!.kind, "unsupported");
    for (const none of [ask({ measure: 5 }), ask({ statement: 1e6 }), third]) {
      assert.equal(refuseStaged(none).length, 1);
      assert.equal(none.value, null);
    }
  });

  /**
   * Play the wheel over the ground for 2 seconds.
   *
   * @param way Factors of the powers of time in the way of its axle along `+X`, metres.
   * @param rolled The same for the way that its turn alone would give.
   * @param first Whether it is the first side of the relation.
   */
  const drive = (kind: "cylinder" | "sphere", radius: number, way: readonly number[], rolled: readonly number[], first: boolean) => {
    const [ground, tread] = [{ type: "body", body: "ground", frame: "top" }, { type: "body", body: "cart", frame: "tread" }] as const;
    const { staging, schedule, motion, numberOf } = playStated({
      end: 2,
      bodies: [
        { id: "ground", rig: GROUND_RIG, fixed: true },
        { id: "cart", rig: drawWheel({ kind, radius }), place: [way, radius, 0], values: { hub: rolled.map((one) => (-one / radius) * (180 / Math.PI)) } },
      ],
      statements: [{
        type: "relation", id: "rolls", meet: "surfaces",
        during: { type: "interval", from: { type: "instant", id: "start" }, to: null }, a: first ? tread : ground, b: first ? ground : tread,
        hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
      }],
    });
    const common = { staging, schedule, motion, question: null, side: "left", resolution: 1e-4 } as const;
    const slip = askBoom(staging, { type: "within", measure: { type: "slip", relation: "rolls" }, within: { most: 0 }, tolerance: 0.001 });
    const along = (measure: "x" | "y" | "z", interval: IAutoMovieMotionInterval) =>
      acceptStaged(measureMotion({ ...common, interval, statement: numberOf("rolls"), measure })).spans;
    return {
      along,
      slid: (second: number): number => {
        const [span] = acceptStaged(measureMotion({ ...common, interval: { start: second, end: second }, statement: slip, measure: 0 })).spans;
        assert.ok(span?.type === "known");
        return span.last;
      },
      at: (measure: "x" | "z", second: number): number => {
        const [span] = along(measure, { start: second, end: second });
        assert.ok(span?.type === "known");
        return span.last;
      },
    };
  };

  test("a wheel that rolls does not slip, however its speed changes and on whichever side it stands", (): void => {
    for (const kind of ["cylinder", "sphere"] as const) for (const first of [false, true]) for (const radius of [0.01, 0.25, 2])
      for (const way of [[0, 1], [0, 0, 0.75, -0.25], [0, -2, 0.5, 0.3]]) {
        const { slid, at } = drive(kind, radius, way, way, first);
        for (const second of [0.7, 2]) for (const value of [slid(second), at("x", second), at("z", second)]) assert.ok(Math.abs(value) < 1e-6, `${kind} ${radius} ${value}`);
      }
  });

  test("a wheel slips by what its axle goes beyond its turn", (): void => {
    for (const kind of ["cylinder", "sphere"] as const) {
      // It turns by 1.2 metres in 2 seconds, and its axle goes twice as far.
      const behind = drive(kind, 0.3, [0, 1.2], [0, 0.6], false);
      assert.ok(Math.abs(behind.slid(2) - 1.2) < 1e-4 && Math.abs(behind.at("x", 2) - 1.2) < 1e-4 && Math.abs(behind.at("z", 2)) < 1e-9);
      // Seen from the wheel, x runs along its own axis and the ground passes along z.
      const before = drive(kind, 0.3, [0, 1.2], [0, 0.6], true);
      assert.ok(Math.abs(before.slid(2) - 1.2) < 1e-4 && Math.abs(before.at("z", 2) + 1.2) < 1e-4 && Math.abs(before.at("x", 2)) < 1e-9);
      // One that spins on the spot goes nowhere and slips by its rim.
      const spun = drive(kind, 0.3, [0], [0, 0.6], false);
      assert.ok(Math.abs(spun.slid(2) - 1.2) < 1e-4 && Math.abs(spun.at("x", 2) + 1.2) < 1e-4);
      // It slides to and fro: the whole way adds up, and the sum along x returns.
      const back = drive(kind, 0.3, [0, 0.6, -0.3], [0], false);
      assert.ok(Math.abs(back.slid(2) - 0.6) < 1e-3 && Math.abs(back.at("x", 2)) < 1e-4);
    }
  });

  test("a wheel that rolls stays on the ground at every second", (): void => {
    for (const kind of ["cylinder", "sphere"] as const) {
      const spans = drive(kind, 0.25, [0, 1], [0, 1], false).along("y", { start: 0, end: 2 });
      assert.ok(spans.length > 0 && spans.every((span) => span.type === "known" && span.by === "samples" && span.least > -1e-3 && span.most < 1e-3));
    }
  });

  test("two wheels that drive each other do not slip, and slip by what one turns beyond the other", (): void => {
    const [low, high]: readonly [number, number] = [0.3, 0.2];
    for (const kind of ["cylinder", "sphere"] as const) for (const beyond of [0, 0.25]) {
      // Each number is the way of a rim in metres. The lower wheel turns by 0.6 in 2 seconds.
      const turn = (way: readonly number[], radius: number): readonly number[] => way.map((one) => (one / radius) * (180 / Math.PI));
      const { staging, schedule, motion, numberOf } = playStated({
        end: 2,
        bodies: [
          { id: "low", rig: drawWheel({ kind, radius: low }), values: { hub: turn([0, 0.1, 0.1], low) } },
          { id: "high", rig: drawWheel({ kind, radius: high }), place: [0, low + high, 0], values: { hub: turn([0, beyond - 0.1, -0.1], high) } },
        ],
        statements: [{
          type: "relation", id: "drives", meet: "surfaces",
          during: { type: "interval", from: { type: "instant", id: "start" }, to: null }, a: { type: "body", body: "low", frame: "tread" }, b: { type: "body", body: "high", frame: "tread" },
          hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
        }],
      });
      const common = { staging, schedule, motion, question: null, side: "left", resolution: 1e-4, interval: { start: 2, end: 2 } } as const;
      const read = (props: Pick<AutoMovieKinematicsMotionMeasuring.IProps, "statement" | "measure">): number => {
        const [span] = acceptStaged(measureMotion({ ...common, ...props })).spans;
        assert.ok(span?.type === "known");
        return span.last;
      };
      const statement: number = numberOf("drives");
      assert.ok(Math.abs(read({ statement, measure: "y" })) < 1e-9);
      assert.ok(Math.abs(read({ statement, measure: "x" })) < 1e-6);
      // The site has its own +Z against the +X of the world, along which the upper rim passes.
      assert.ok(Math.abs(read({ statement, measure: "z" }) + 2 * beyond) < 1e-4, `${kind} ${beyond} ${read({ statement, measure: "z" })}`);
      const slid: number = read({ measure: 0, statement: askBoom(staging, { type: "within", measure: { type: "slip", relation: "drives" }, within: { most: 0 }, tolerance: 0.001 }) });
      assert.ok(Math.abs(slid - 2 * beyond) < 1e-4);
    }
  });

  test("the way covered adds up, also where it leads back, and counts from its instant", (): void => {
    const played = (place: readonly (number | readonly number[])[], since: string) => {
      const { staging, schedule, motion } = playStated({
        end: 2, instants: { half: 0.5 }, statements: [],
        bodies: [{ id: "cart", rig: drawWheel({ kind: "sphere", radius: 0.2 }), place }],
      });
      const statement = askBoom(staging, {
        type: "within", tolerance: 0.001, within: { most: 9 },
        measure: { type: "travel", frame: { type: "body", body: "cart" }, in: { type: "world" }, since: { type: "instant", id: since } },
      });
      return (second: number): number => {
        const [span] = acceptStaged(measureMotion({
          staging, schedule, motion, statement, measure: 0, question: null, side: "left", resolution: 1e-4, interval: { start: second, end: second },
        })).spans;
        assert.ok(span?.type === "known");
        return span.last;
      };
    };
    // One goes up a slope, the other forth by 0.3 m and back again.
    const slope = played([[0, 0.3], [0, 0.4], 0], "half");
    for (const [second, way] of [[0.2, 0], [0.5, 0], [1.5, 0.5], [2, 0.75]] as const) assert.ok(Math.abs(slope(second) - way) < 1e-4);
    const back = played([[0, 0.6, -0.3], 0, 0], "start");
    for (const [second, way] of [[1, 0.3], [2, 0.6]] as const) assert.ok(Math.abs(back(second) - way) < 1e-3);
  });

  test("a frame with a delay goes the way of its leader later, and waits where that began", (): void => {
    for (const [seconds, frame] of [[0.5, undefined], [1.25, "tread"]] as const) {
      // Its way is a parabola, so that both its place and its speed change.
      const x = (second: number): number => 0.2 + second ** 2;
      const { staging, schedule, motion } = playStated({
        end: 2, statements: [],
        bodies: [{ id: "cart", rig: drawWheel({ kind: "sphere", radius: 0.2 }), place: [[0.2, 0, 1], 0, 0] }],
      });
      const leader = { type: "body", body: "cart", ...(frame === undefined ? {} : { frame }) } as const;
      const read = (second: number, order: 0 | 1): number => {
        const distance: IAutoMovieStagingMeasure = {
          type: "distance", from: { type: "delayed", frame: leader, seconds }, to: leader,
          // The tread's +Z points along world -X. The direction is local to the delayed frame.
          along: frame === undefined ? { x: 1, y: 0, z: 0 } : { x: 0, y: 0, z: -1 },
        };
        const statement = askBoom(staging, {
          type: "within", tolerance: 0.001, within: { most: 9 }, measure: order === 0 ? distance : { type: "rate", of: distance },
        });
        const [span] = acceptStaged(measureMotion({
          staging, schedule, motion, statement, measure: 0, question: null, side: "right", resolution: 1e-4, interval: { start: second, end: second },
        })).spans;
        assert.ok(span?.type === "known");
        return span.first;
      };
      for (const second of [0, 0.3, 0.9, 1.6]) {
        const then: number = Math.max(0, second - seconds);
        assert.ok(Math.abs(read(second, 0) - (x(second) - x(then))) < 1e-6);
        assert.ok(Math.abs(read(second, 1) - (2 * second - 2 * then)) < 1e-6);
      }
    }
  });

  test("what the rig does not state is unknown and not 0", (): void => {
    const { spans } = measure({ type: "effort", coordinate: { body: "excavator", of: "slew" } }, { start: 0, end: 6 });
    assert.ok(spans.length > 0 && spans.every((span) => span.type === "unknown" && span.missing.length > 0));
  });

  test("public trace propagates ordered solid source findings on usable curves and before null refusal (#8734)", (): void => {
    const body = (id: string, x: number): playStated.IBody => ({
      id,
      place: [x, 0, 0],
      rig: createBlockRig({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] }),
    });
    const breakBox = (staging: ReturnType<typeof playStated>["staging"], badIndices: ReadonlySet<number>) => ({
      ...staging,
      bodies: staging.bodies.map((b, idx) =>
        badIndices.has(idx)
          ? {
              ...b,
              rig: {
                ...b.rig,
                rig: {
                  ...b.rig.rig,
                  links: b.rig.rig.links.map((link) => ({
                    ...link,
                    solids: link.solids.map((s) =>
                      s.kind === "box" ? { ...s, halfExtents: { ...s.halfExtents, x: -0.1 } } : s,
                    ),
                  })),
                },
              },
            }
          : b,
      ),
    });

    // 1. Refusal (curve === null): two malformed solids fail clearance preparation across the whole interval.
    // Public trace must preserve BOTH preparation errors in order BEFORE the trace "missing" refusal.
    const refusedPlayed = playStated({
      end: 1,
      bodies: [body("a", 0), body("b0", 0.5), body("b1", 1), body("b2", 2)],
      statements: [{
        type: "goal",
        id: "apart",
        when: { type: "moment", at: atMoment("start") },
        aim: {
          type: "measure",
          measure: { type: "clearance", a: { bodies: ["a"] }, b: { bodies: ["b0", "b1", "b2"] } },
          within: { least: 0 },
        },
      }],
    });
    const refused = AutoMovieKinematicsMotionMeasuring.trace({
      staging: breakBox(refusedPlayed.staging, new Set([2, 3])),
      schedule: refusedPlayed.schedule,
      motion: refusedPlayed.motion,
      statement: refusedPlayed.numberOf("apart"),
      measure: 0,
      interval: { start: 0, end: 1 },
      tolerance: 0.01,
    });
    assert.equal(refused.success, false);
    assert.equal(refused.value, null);
    assert.deepEqual(
      refused.errors.map(({ producer, kind, severity, segments }) => [producer, kind, severity, segments]),
      [
        ["AutoMoviePhysicsClearancePreparing.prepare", "range", "error", ["links", 2, "solids", 0]],
        ["AutoMoviePhysicsClearancePreparing.prepare", "range", "error", ["links", 3, "solids", 0]],
        ["AutoMovieKinematicsMotionMeasuring.trace", "missing", "error", ["measure"]],
      ],
    );

    // 2. Mixed usable curve: a vs b0 is valid (0.3 m) on [0, 0.5], then b0 carries malformed b1 during [0.5, 1].
    // Public trace must return the usable curve, propagate the solid preparation error in `errors`,
    // and preserve the missing-span warning in `warnings` (never collapsing error into warning or dropping it).
    const mixedPlayed = playStated({
      end: 1,
      instants: { half: 0.5 },
      bodies: [body("a", 0), body("b0", 0.5), body("b1", 2)],
      statements: [
        {
          type: "relation",
          id: "carry",
          meet: "frames",
          during: { type: "interval", from: { type: "instant", id: "half" }, to: null },
          a: { type: "body", body: "b0" },
          b: { type: "body", body: "b1" },
        },
        {
          type: "goal",
          id: "apart",
          when: { type: "moment", at: atMoment("start") },
          aim: {
            type: "measure",
            measure: { type: "clearance", a: { bodies: ["a"] }, b: { bodies: ["b0"], carried: true } },
            within: { least: 0 },
          },
        },
      ],
    });
    const mixed = AutoMovieKinematicsMotionMeasuring.trace({
      staging: breakBox(mixedPlayed.staging, new Set([2])),
      schedule: mixedPlayed.schedule,
      motion: mixedPlayed.motion,
      statement: mixedPlayed.numberOf("apart"),
      measure: 0,
      interval: { start: 0, end: 1 },
      tolerance: 0.01,
    });
    assert.equal(mixed.success, false);
    assert.ok(mixed.value !== null, "mixed clearance must retain usable curve from [0, 0.5]");
    assert.equal(mixed.value.unit, "m");
    const sample = new Float64Array(1);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(mixed.value.values, 0.25, "right", sample);
    assert.ok(Math.abs(sample[0]! - 0.3) < 1e-9, `expected 0.3 m clearance on [0, 0.5], got ${sample[0]}`);
    assert.deepEqual(
      mixed.errors.map(({ producer, kind, severity, segments }) => [producer, kind, severity, segments]),
      [["AutoMoviePhysicsClearancePreparing.prepare", "range", "error", ["links", 2, "solids", 0]]],
    );
    assert.deepEqual(
      mixed.warnings?.map(({ producer, kind, severity }) => [producer, kind, severity]),
      [["AutoMovieKinematicsMotionMeasuring.trace", "missing", "warning"]],
    );

    // 3. Warning-only control on public trace: valid clearance on [0, 0.5] while b0 is absent on [0.5, 1]
    // succeeds with the usable curve and warning severity intact, and zero errors.
    const partialMotion = {
      ...mixedPlayed.motion,
      relations: [],
      bodies: mixedPlayed.motion.bodies.map((b, idx) =>
        idx === 1 ? { ...b, exists: [{ start: 0, end: 0.5 }] } : b,
      ),
    };
    const warnOnly = AutoMovieKinematicsMotionMeasuring.trace({
      staging: mixedPlayed.staging,
      schedule: mixedPlayed.schedule,
      motion: partialMotion,
      statement: mixedPlayed.numberOf("apart"),
      measure: 0,
      interval: { start: 0, end: 1 },
      tolerance: 0.01,
    });
    assert.equal(warnOnly.success, true);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(warnOnly.value.values, 0.25, "right", sample);
    assert.ok(Math.abs(sample[0]! - 0.3) < 1e-9);
    assert.deepEqual(
      warnOnly.warnings?.map(({ producer, kind, severity }) => [producer, kind, severity]),
      [["AutoMovieKinematicsMotionMeasuring.trace", "missing", "warning"]],
    );
  });

  test("public trace skips context/curve reads on invalid requests and preserves edit/restore/fresh parity", (): void => {
    const { staging, schedule, motion } = writeBoom(30);
    let curveReads: number = 0;
    const countedMotion = {
      ...motion,
      get curves() {
        ++curveReads;
        return motion.curves;
      },
    };
    const stmt = askBoom(staging, { type: "within", measure: angle, within: { most: 0 }, tolerance: 0.1 });
    // Invalid interval (zero length), invalid statement index, and invalid measure index must refuse before touching motion.curves.
    assert.equal(refuseStaged(AutoMovieKinematicsMotionMeasuring.trace({
      staging, schedule, motion: countedMotion, interval: { start: 2, end: 2 }, measure: 0, tolerance: 0.01, statement: stmt,
    })).length, 1);
    assert.equal(refuseStaged(AutoMovieKinematicsMotionMeasuring.trace({
      staging, schedule, motion: countedMotion, interval: { start: 0, end: 6 }, measure: 0, tolerance: 0.01, statement: 999,
    })).length, 1);
    assert.equal(refuseStaged(AutoMovieKinematicsMotionMeasuring.trace({
      staging, schedule, motion: countedMotion, interval: { start: 0, end: 6 }, measure: 99, tolerance: 0.01, statement: stmt,
    })).length, 1);
    assert.equal(curveReads, 0);

    // Edit tolerance -> fresh parity -> restore tolerance -> initial parity.
    const t1 = acceptStaged(AutoMovieKinematicsMotionMeasuring.trace({
      staging, schedule, motion, interval: { start: 0, end: 6 }, measure: 0, tolerance: 0.1, statement: stmt,
    }));
    const t2 = acceptStaged(AutoMovieKinematicsMotionMeasuring.trace({
      staging, schedule, motion, interval: { start: 0, end: 6 }, measure: 0, tolerance: 0.001, statement: stmt,
    }));
    assert.ok(t2.error <= 0.001 + 1e-12);
    const t1Restored = acceptStaged(AutoMovieKinematicsMotionMeasuring.trace({
      staging, schedule, motion, interval: { start: 0, end: 6 }, measure: 0, tolerance: 0.1, statement: stmt,
    }));
    assert.deepEqual(t1Restored, t1);
  });
});
