import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStaging } from "@automovie/interface";
import {
  AutoMovieKinematicsStagingReporting,
  type AutoMovieKinematicsStepPlaying,
} from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { createDatabase } from "../records/createDatabase";
import { read } from "../test/read";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createRowRig } from "../test/trial/createRowRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import type { IPlayedStaging } from "./IPlayedStaging";
import { compileStagingMotion } from "./compileStagingMotion";
import { registerPasses } from "./registerPasses";
import { reportPlayed } from "./reportPlayed";

type Ranges = NonNullable<AutoMovieKinematicsStagingReporting.IProps["ranges"]>;

/** One-second strokes from rest to rest. Only the last return can travel nine degrees. */
function strokes(count: number, end: number): IAutoMovieStaging {
  const rig = createRowRig("shaft", ["hinge"], { speed: 16, acceleration: 50 });
  const knots = Array.from({ length: count + 1 }, (_, i) => momentAt("t" + i, i));
  return {
    ...TRIAL_SETTING, id: "reversals", end: atMoment("t" + count),
    bodies: [placeBody("shaft", rig, {}, true)],
    statements: [
      ...knots,
      {
        type: "base", id: "turn", body: "shaft", pace: { type: "keyed" },
        during: spanOf(atMoment("t0"), atMoment("t" + count)), correction: { by: [] },
        keys: knots.map(({ id }, i) => ({
          at: atMoment(id),
          values: [{ of: "hinge", axis: "turn", value: i === count ? end : i % 2 ? 8 : 0, rate: 0 }],
        })),
      },
    ],
  };
}

function measure(
  passes: AutoMovieKinematicsStepPlaying.IPasses,
  played: IPlayedStaging,
  ranges: Ranges,
  count: number,
) {
  const basis = played.reportBasis;
  assert.equal(basis.type, "played");
  const used = ranges.map(() => 0);
  const lower = ranges.map(() => 0);
  const upper = ranges.map(() => 0);
  const taken = ranges.map((row, i) => ({
    ...row,
    get raw() {
      ++used[i]!;
      const raw = row.raw;
      return {
        ...raw,
        get least() { ++lower[i]!; return raw.least; },
        get greatest() { ++upper[i]!; return raw.greatest; },
      };
    },
  }));
  const visits = Array.from({ length: count }, () => 0);
  const terms = visits.map(() => [0, 0, 0, 0]);
  const index = played.motion.bodies[0]!.coordinates[0]!;
  const curves = played.motion.curves.map((curve, i) => i !== index ? curve : {
    ...curve,
    coefficients: new Proxy(curve.coefficients, {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/.test(key)) {
          const offset = Number(key);
          const piece = Math.floor(offset / 4);
          ++visits[piece]!;
          ++terms[piece]![offset % 4]!;
        }
        const value = Reflect.get(target, key, target);
        // Native methods bound to the underlying array bypass the index counter.
        if (typeof value === "function" || key === "buffer")
          assert.fail(`Unmeasured coefficient access through ${String(key)}`);
        return value;
      },
    }),
  });
  // Read the report directly so encoding a record key cannot count as a curve evaluation.
  const answer = reportPlayed({
    ...passes,
    reportStaging: (_, props) => AutoMovieKinematicsStagingReporting.report(props),
  }, {
    ...played,
    motion: { ...played.motion, curves },
    reportBasis: {
      ...basis,
      played: { ...basis.played, checked: { ...basis.played.checked, ranges: taken } },
    },
  });
  return { answer, visits, terms, used, lower, upper };
}

test("a checked acceleration shares one cubic with speed and position until the last stroke changes", () => {
  for (const count of [4, 8]) {
    const db = createDatabase();
    try {
      const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
      read(db, (context) => {
        const passes = register(context);
        const play = (end: number, source = passes) => {
          const result = compileStagingMotion({
            passes: source, staging: strokes(count, end), continues: null,
            rig: () => assert.fail("The shaft is inline."),
          });
          assert.ok(result.value && result.value.reportBasis.type === "played");
          return result.value;
        };
        const original = play(0);
        const basis = original.reportBasis;
        assert.equal(basis.type, "played");
        const ranges = basis.played.checked.ranges!;
        // For an eight-degree cubic the speed peaks halfway at 12 deg/s.
        // The endpoint accelerations have opposite signs and magnitude 48 deg/s2.
        for (const order of [0, 1, 2]) {
          const rows = ranges.filter((row) => row.order === order);
          assert.deepEqual(rows.map(({ start }) => start), Array.from({ length: count }, (_, i) => i));
          for (const { raw } of rows) {
            assert.equal(Math.max(Math.abs(raw.least), Math.abs(raw.greatest)), [8, 12, 48][order]);
            if (order === 2) assert.deepEqual([raw.least, raw.greatest], [-48, 48]);
          }
        }
        const first = measure(passes, original, ranges, count);
        assert.deepEqual(first.answer, measure(passes, original, [], count).answer);
        assert.deepEqual(first.answer.report.limits, []);
        assert.deepEqual(first.answer.findings, []);
        assert.deepEqual(first.used, ranges.map(() => 1));
        assert.deepEqual(first.lower, first.used);
        assert.deepEqual(first.upper, first.used);
        // Restarting a cubic reads four terms for position, three for speed
        // and two for the remaining coefficients. All three limits share that work.
        for (const n of first.visits) assert.ok(n > 0 && n <= 9, String(n));
        for (const row of first.terms)
          for (const [i, maximum] of [1, 2, 3, 3].entries())
            assert.ok(row[i]! > 0 && row[i]! <= maximum, JSON.stringify(row));

        const changed = play(-1);
        const stale = measure(passes, changed, ranges, count);
        assert.deepEqual(stale.answer, measure(passes, changed, [], count).answer);
        const cold = createDatabase();
        try {
          const prepare = registerPasses(AutoMovieCompilerRecording.create({ registry: cold }));
          read(cold, (query) => {
            const fresh = prepare(query);
            const independent = play(-1, fresh);
            assert.deepEqual(independent.motion, changed.motion);
            assert.deepEqual(measure(fresh, independent, [], count).answer, stale.answer);
          });
        } finally {
          cold.close();
        }
        for (const [i, row] of ranges.entries()) {
          if (row.start === count - 1) assert.equal(stale.used[i], 0);
          else if (row.order === 2) assert.ok(stale.used[i]! > 0);
          else assert.equal(stale.used[i], 1);
        }
        assert.deepEqual(stale.lower, stale.used);
        assert.deepEqual(stale.upper, stale.used);
        // The last stroke peaks at 13.5 deg/s and reaches 54 deg/s2 at both ends.
        const { limits } = stale.answer.report;
        assert.deepEqual(limits.map(({ limit, answer }) => [limit.field, answer.worst]),
          [["acceleration", count - 1], ["acceleration", count]]);
        // The report gives the size of each miss. Recover its direction from
        // the played piece on the right at entry and on the left at exit.
        const { motion } = changed;
        const curve = motion.curves[motion.bodies[0]!.coordinates[0]!]!;
        const { locateCurvePiece, cubicAcceleration } = AutoMovieGeometryCubicPieceOperations;
        const excess = limits.map(({ answer, limit }, i) => {
          assert.ok(answer.worst !== null);
          const spot = locateCurvePiece(
            curve.times,
            answer.worst,
            i === 0 ? "right" : "left",
            curve.repeats?.count ?? 1,
          );
          assert.equal(spot.outside, false);
          const acceleration = cubicAcceleration(curve.coefficients, 4 * spot.piece, spot.seconds);
          assert.equal(acceleration, i === 0 ? -54 : 54);
          return acceleration - Math.sign(acceleration) * limit.limit.value;
        });
        assert.deepEqual(excess, [-4, 4]);
        for (const { answer: { outcome } } of limits) {
          assert.equal(outcome.type, "nearest");
          assert.equal(outcome.remains.unit, "deg/s2");
          assert.equal(outcome.remains.value, 4);
        }
        assert.deepEqual(stale.answer.findings.map(({ kind, severity }) => [kind, severity]), [["missed", "error"]]);
        assert.deepEqual(measure(passes, original, ranges, count), first);
        const restored = play(0);
        assert.deepEqual(measure(passes, restored, ranges, count), first);
      });
    } finally {
      db.close();
    }
  }
});
