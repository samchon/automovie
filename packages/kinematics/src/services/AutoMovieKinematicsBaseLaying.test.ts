import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
  IAutoMovieStaging,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { readStaged } from "../internal/test/readStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { AutoMovieKinematicsBaseLaying } from "./AutoMovieKinematicsBaseLaying";
import { AutoMovieKinematicsEasedStep } from "./AutoMovieKinematicsEasedStep";
import { AutoMovieKinematicsPhaseCut } from "./AutoMovieKinematicsPhaseCut";

const evaluate = (curve: IAutoMovieStagedCurve, second: number): number => {
  const piece: number = Math.max(0, curve.times.subarray(0, -1).filter((time) => time <= second).length - 1);
  const u: number = second - (curve.times[piece] ?? 0);
  return [0, 1, 2, 3].reduce((sum, power) => sum + (curve.coefficients[4 * piece + power] ?? 0) * u ** power, 0);
};
const lift: IAutoMovieStaging = {
  ...EXCAVATOR_DIGS_STAGING,
  statements: [
    ...EXCAVATOR_DIGS_STAGING.statements.filter((statement) => statement.type === "instant"),
    {
      type: "base", id: "raise", location: EXCAVATOR_DIGS_STAGING.location, body: "excavator", pace: { type: "keyed" },
      during: { type: "interval", from: { type: "instant", id: "start" }, to: { type: "instant", id: "turned" } },
      keys: [
        { at: { type: "instant", id: "start" }, values: [{ of: "boom", value: -20, rate: 0 }] },
        { at: { type: "instant", id: "turned" }, values: [{ of: "boom", value: -50, rate: 0 }] },
      ],
    },
  ],
};

describe("Curves of a base", (): void => {
  const lay = (declared: IAutoMovieStaging, seconds: (staging: IAutoMovieResolvedStaging) => Float64Array): readonly IAutoMovieResolvedPieces[] => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(declared));
    const schedule: IAutoMovieResolvedSchedule = acceptStaged(AutoMovieKinematicsPhaseCut.cut({ staging, seconds: seconds(staging), missed: [] }));
    return acceptStaged(AutoMovieKinematicsBaseLaying.lay({ staging, schedule, carried: [] }));
  };

  test("a coordinate has the stated values at its keys and lies between them", (): void => {
    const pieces = lay(lift, (staging) => Float64Array.from(staging.moments, (moment, index) => (index === 0 ? 0 : moment.second ?? 6)));
    const [, boom, stick] = pieces.find((one) => one.body === 1)?.coordinates ?? [];
    assert.ok(boom);
    assert.ok(Math.abs(evaluate(boom, 0) + 20) < 1e-9);
    assert.ok(Math.abs(evaluate(boom, 2) + 35) < 1e-9);
    assert.ok(Math.abs(evaluate(boom, 4) + 50) < 1e-9);
    assert.equal(stick, null);
    assert.equal(pieces.find((one) => one.body === 1)?.still[2], 70);
  });

  test("a coordinate that still moves at the end of its base comes to rest a little further on", (): void => {
    const moving: IAutoMovieStaging = {
      ...lift,
      statements: lift.statements.map((statement): IAutoMovieStagingStatement =>
        statement.type === "base"
          ? { ...statement, keys: statement.keys.map((key, index) => (index === 1 ? { ...key, values: [{ of: "boom", value: -50, rate: -6 }] } : key)) }
          : statement),
    };
    const boom = lay(moving, (staging) => Float64Array.from(staging.moments, (moment, index) => (index === 0 ? 0 : moment.second ?? 9)))
      .find((one) => one.body === 1)?.coordinates[1];
    assert.ok(boom);
    const seconds = Array.from({ length: 46 }, (_, index) => 4 + index / 10);
    const values = seconds.map((second) => evaluate(boom, second));
    assert.ok(Math.abs((values[0] ?? 0) + 50) < 1e-9);
    values.slice(1).forEach((value, index) => assert.ok(value <= (values[index] ?? 0) + 1e-9));
    assert.ok((values.at(-1) ?? 0) < -50 && Math.abs((values.at(-1) ?? 0) - (values.at(-2) ?? 0)) < 1e-9);
  });

  test("a base that begins away from the start is refused, and with a ramp it takes over", (): void => {
    const apart = (ramp?: number): IAutoMovieStaging => ({
      ...lift,
      statements: lift.statements.map((statement): IAutoMovieStagingStatement =>
        statement.type === "base"
          ? {
              ...statement, ...(ramp === undefined ? {} : { ramp }),
              keys: statement.keys.map((key, index) => (index === 0 ? { ...key, values: [{ of: "boom", value: -30, rate: 0 }] } : key)),
            }
          : statement),
    });
    const seconds = (staging: IAutoMovieResolvedStaging): Float64Array => Float64Array.from(staging.moments, (moment, index) => (index === 0 ? 0 : moment.second ?? 6));
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(apart()));
    const schedule: IAutoMovieResolvedSchedule = acceptStaged(AutoMovieKinematicsPhaseCut.cut({ staging, seconds: seconds(staging), missed: [] }));
    refuseStaged(AutoMovieKinematicsBaseLaying.lay({ staging, schedule, carried: [] }));
    const boom = lay(apart(1), seconds).find((one) => one.body === 1)?.coordinates[1];
    assert.ok(boom);
    assert.ok(Math.abs(evaluate(boom, 0) + 20) < 1e-9);
    assert.ok(Math.abs(evaluate(boom, 2) + 40) < 1e-9);
  });

  test("a movement that passes its last key runs on until it is over", (): void => {
    const through: IAutoMovieStaging = {
      ...lift,
      statements: lift.statements.map((statement): IAutoMovieStagingStatement =>
        statement.type === "base"
          ? {
              ...statement,
              pace: { type: "eased", passes: 0.8 },
              during: { ...statement.during, to: null },
              keys: statement.keys.map((key) => ({ ...key, values: key.values.map(({ of, value }) => ({ of, value })) })),
            }
          : statement),
    };
    const pieces = lay(through, (staging) => Float64Array.from(staging.moments, (moment, index) => (index === 0 ? 0 : moment.second ?? 6)));
    const boom = pieces.find((one) => one.body === 1)?.coordinates[1];
    assert.ok(boom);
    const { done } = acceptStaged(AutoMovieKinematicsEasedStep.shape({ peak: 0.5, meets: { type: "share", share: 0.8 } }));
    assert.ok(Math.abs(evaluate(boom, 4) + 50) < 1e-9);
    assert.ok(evaluate(boom, 4.5) < -50);
    assert.ok(Math.abs(evaluate(boom, 5) - (-20 - 30 / done)) < 1e-9);
    assert.ok(Math.abs(evaluate(boom, 5.9) - evaluate(boom, 5)) < 1e-9);
  });

  test("a base that repeats joins its passes without a jump", (): void => {
    const declared: IAutoMovieStaging = {
      ...HORSE_TROTS_STAGING,
      statements: HORSE_TROTS_STAGING.statements.map((statement): IAutoMovieStagingStatement =>
        statement.type === "cycle" ? { ...statement, until: { type: "passes", count: 3 } } : statement),
    };
    const pieces = lay(declared, (staging) => Float64Array.from(staging.moments, (moment, index) => {
      if (index === 0) return 0;
      const pass: number = moment.statement?.passes[0] ?? 3;
      return moment.second ?? Math.min(2.1, 0.7 * pass + (moment.statement?.path.at(-1)?.endsWith("-up") ? 0.3 : 0));
    }));
    const horse = pieces.find((one) => one.body === 1);
    const moved = (horse?.coordinates ?? []).filter((curve) => curve !== null);
    assert.equal(moved.length, 2);
    for (const curve of moved) assert.ok(Math.abs(evaluate(curve, 0.7 - 1e-9) - evaluate(curve, 0.7)) < 1e-6);
  });
});
