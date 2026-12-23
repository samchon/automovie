import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { readStaged } from "../internal/test/readStaged";
import { AutoMovieKinematicsBaseChecking } from "./AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsPhaseCut } from "./AutoMovieKinematicsPhaseCut";

describe("What a movement does not meet", (): void => {
  /** The first four seconds, in which only the boom moves from one value over another and back. */
  const check = (middle: number): AutoMovieKinematicsBaseChecking.IChecked => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged({
      ...EXCAVATOR_DIGS_STAGING, clearance: null,
      statements: EXCAVATOR_DIGS_STAGING.statements.filter((statement) => statement.type === "instant"),
    }));
    const seconds = Float64Array.from(staging.moments, (moment, index) => (index === 0 ? 0 : moment.second ?? 6));
    const schedule: IAutoMovieResolvedSchedule = acceptStaged(AutoMovieKinematicsPhaseCut.cut({ staging, seconds, missed: [] }));
    const interval = { start: 0, end: 6 };
    const constant = (kind: IAutoMovieStagedCurve["kind"], values: readonly number[]): IAutoMovieStagedCurve => ({
      kind, width: values.length as IAutoMovieStagedCurve["width"], times: Float64Array.of(0, 6), coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])),
    });
    // -20 + (middle + 20) * (s / 3) * (2 - s / 3): a parabola with its top at 3 seconds.
    const rise: number = middle + 20;
    const boom: IAutoMovieStagedCurve = { kind: "scalar", width: 1, times: Float64Array.of(0, 6), coefficients: Float64Array.of(-20, (2 * rise) / 3, -rise / 9, 0) };
    const pieces: readonly IAutoMovieResolvedPieces[] = staging.bodies.map((body, index) => ({
      body: index, interval, holder: -1, place: constant("place", [0, 0, 0]), attitude: constant("attitude", [0, 0, 0, 1]),
      coordinates: body.rig.coordinates.map((one) => (one.of === "boom" ? boom : one.of === "stick" ? constant("scalar", [70]) : constant("scalar", [one.rest]))),
    }));
    return acceptStaged(AutoMovieKinematicsBaseChecking.check({ staging, schedule, pieces, masses: [], clearances: [] }));
  };

  test("a movement within every range asks for no solve", (): void => {
    const { violations, spans } = check(20);
    assert.equal(violations.length, 0);
    assert.equal(spans.length, 0);
  });

  test("a range that is left is named with its seconds and its amount", (): void => {
    const { violations, spans } = check(60);
    const [found] = violations;
    assert.equal(violations.length, 1);
    assert.ok(found && found.of.type === "limit" && found.of.part === "boom");
    assert.ok(Math.abs(found.worst - 3) < 1e-3);
    assert.ok(Math.abs(Math.abs(found.remains.value) - 15) < 1e-6);
    const half: number = 3 * Math.sqrt(1 - 65 / 80);
    assert.ok(found.interval.start <= 3 - half && found.interval.start > 3 - half - 0.05);
    assert.equal(spans.length, 1);
    assert.deepEqual(spans[0]?.unknowns.map((one) => [one.body, one.root, [...one.coordinates]]), [[1, false, [1]]]);
  });

  test("a fault of a few milliseconds is found", (): void => {
    const { violations } = check(45.00001);
    assert.equal(violations.length, 1);
  });
});
