import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
  IAutoMovieStaging,
  IAutoMovieStagingStatement,
  IAutoMovieStagingValue,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { EXCAVATOR_RIG } from "../internal/test/EXCAVATOR_RIG";
import { FOUR_LEGGED_RIG } from "../internal/test/FOUR_LEGGED_RIG";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { TWO_LEGGED_RIG } from "../internal/test/TWO_LEGGED_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { readStaged } from "../internal/test/readStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { type IPlainBase, stageBases } from "../internal/test/stageBases";
import { AutoMovieKinematicsBaseLaying } from "./AutoMovieKinematicsBaseLaying";
import { AutoMovieKinematicsEasedStep } from "./AutoMovieKinematicsEasedStep";
import { AutoMovieKinematicsPhaseCut } from "./AutoMovieKinematicsPhaseCut";

const at = (curve: IAutoMovieStagedCurve, second: number, side: "left" | "right" = "right"): readonly [value: number, rate: number] => {
  const [value, rate] = [new Float64Array(curve.width), new Float64Array(curve.width)];
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, value, rate);
  return [value[0] ?? Number.NaN, rate[0] ?? Number.NaN];
};
const evaluate = (curve: IAutoMovieStagedCurve, second: number): number => at(curve, second)[0];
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

describe("One coordinate through its bases", (): void => {
  type Value = IAutoMovieStagingValue & { readonly value: number; readonly rate?: number };
  /** One turning coordinate of each rig: a hinge with an acceleration, a hinge without one and the swing of a ball. */
  const JOINTS = [
    { rig: EXCAVATOR_RIG, name: { of: "boom" }, acceleration: 40 },
    { rig: FOUR_LEGGED_RIG, name: { of: "loin", axis: "side" }, acceleration: null },
    { rig: TWO_LEGGED_RIG, name: { of: "upper-arm", axis: "x" }, acceleration: null },
  ] as const;
  const each = (run: (value: (value: number, rate?: number) => readonly Value[], lay: (start: readonly Value[], bases: readonly IPlainBase[], end: number) => ReturnType<typeof AutoMovieKinematicsBaseLaying.lay>, joint: (typeof JOINTS)[number]) => void): void =>
    JOINTS.forEach((joint) => run(
      (value, rate) => [{ ...joint.name, value, ...(rate === undefined ? {} : { rate }) }],
      (start, bases, end) => AutoMovieKinematicsBaseLaying.lay({ ...stageBases([joint.rig], [start], bases, end), carried: [] }),
      joint,
    ));
  const only = (result: ReturnType<typeof AutoMovieKinematicsBaseLaying.lay>): IAutoMovieStagedCurve => {
    const curves = (acceptStaged(result)[0]?.coordinates ?? []).filter((curve) => curve !== null);
    assert.equal(curves.length, 1);
    return curves[0] as IAutoMovieStagedCurve;
  };
  const smooth = (curve: IAutoMovieStagedCurve): void => {
    for (const second of curve.times) {
      const [before, after] = [at(curve, second, "left"), at(curve, second)];
      assert.ok(Math.abs(before[0] - after[0]) < 1e-9 && Math.abs(before[1] - after[1]) < 1e-9, `a jump at ${second} s`);
    }
  };

  test("a rate that is left at the end runs out within the acceleration of the rig, or in the time of the last piece", (): void => {
    each((value, lay, { acceleration }) => {
      const curve = only(lay(value(0, 0), [{ from: 0, to: 2, keys: [[0, value(0, 0)], [2, value(10, 8)]] }], 9));
      smooth(curve);
      const seconds: number = acceleration === null ? 2 : (2 * 8) / acceleration;
      assert.ok(Math.abs(curve.times.at(-1)! - (2 + seconds)) < 1e-12);
      // Half of the way that the rate would go in that time.
      assert.ok(Math.abs(evaluate(curve, 9) - (10 + (8 * seconds) / 2)) < 1e-9);
      const greatest: number = Math.abs(at(curve, 2 + seconds / 2)[1] - 8) / (seconds / 2);
      assert.ok(Math.abs(greatest - 8 / seconds) < 1e-9);
    });
  });

  test("passes that follow each other go on without a stop", (): void => {
    each((value, lay) => {
      const passes: readonly IPlainBase[] = [0, 1, 2].map((pass) => ({
        from: pass, to: pass + 1,
        keys: ([[0, 0], [0.25, 10], [0.5, 5], [0.75, -5], [1, 0]] as const).map(([share, turn]) => [pass + share, value(turn)] as const),
      }));
      const curve = only(lay([], passes, 3));
      smooth(curve);
      // Between the lowest and the highest key it goes through 0 and does not rest there.
      assert.ok(at(curve, 1)[1] > 20 && at(curve, 2)[1] > 20);
      assert.ok(at(curve, 3, "left")[1] === 0);
    });
  });

  test("behind its ramp a later base is played as if it were alone", (): void => {
    each((value, lay) => {
      const later: IPlainBase = { from: 2, to: 6, ramp: 1, keys: [[2, value(0)], [4, value(12)], [6, value(20)]] };
      const both = only(lay(value(5), [{ from: 0, to: 4, keys: [[0, value(5)], [4, value(-15)]] }, later], 8));
      const alone = only(lay(value(0), [later], 8));
      smooth(both);
      for (const second of [3, 3.5, 4.7, 6, 8]) assert.ok(Math.abs(evaluate(both, second) - evaluate(alone, second)) < 1e-9);
      assert.ok(Math.abs(evaluate(both, 2) + 5) < 1e-9);
    });
  });

  test("a small difference runs out until the next key, a large one and two bases at one time are refused", (): void => {
    each((value, lay) => {
      const base = (first: number): IPlainBase => ({ from: 0, to: 4, keys: [[0, value(first)], [2, value(8)], [4, value(20)]] });
      const curve = only(lay(value(0), [base(0.05)], 5));
      smooth(curve);
      assert.ok(evaluate(curve, 0) === 0 && Math.abs(evaluate(curve, 2) - 8) < 1e-9);
      assert.ok(Math.abs(at(curve, 3)[0] - evaluate(only(lay(value(0.05), [base(0.05)], 5)), 3)) < 1e-9);
      assert.equal(refuseStaged(lay(value(0), [base(1)], 5)).length, 1);
      assert.equal(refuseStaged(lay(value(0), [base(0), { from: 3, to: 5, keys: [[3, value(12)], [5, value(20)]] }], 5)).length, 1);
      // Nobody stated where this one begins, so it begins with the base.
      assert.ok(evaluate(only(lay([], [base(1)], 5)), 0) === 1);
    });
  });

  test("an eased base meets every key, with the stated rate where one is stated", (): void => {
    each((value, lay) => {
      const curve = only(lay(value(0), [{ from: 0, to: 6, pace: { type: "eased" }, keys: [[0, value(0)], [2, value(-10, -5)], [4, value(6)]] }], 6));
      smooth(curve);
      assert.ok(Math.abs(evaluate(curve, 2) + 10) < 1e-9 && Math.abs(at(curve, 2)[1] + 5) < 1e-6);
      assert.ok(Math.abs(evaluate(curve, 4) - 6) < 1e-9 && Math.abs(at(curve, 4)[1]) < 1e-9);
    });
  });

  test("a share goes to its parts, which always sum to it", (): void => {
    const bend = (value: number): readonly Value[] => [{ of: "back-side", value }];
    const [piece] = acceptStaged(AutoMovieKinematicsBaseLaying.lay({
      ...stageBases([FOUR_LEGGED_RIG], [bend(2)], [{ from: 0, to: 2, keys: [[0, bend(2)], [1, bend(-7)], [2, bend(10)]] }], 3), carried: [],
    }));
    const parts = (piece?.coordinates ?? []).filter((curve) => curve !== null);
    assert.equal(parts.length, 2);
    for (const [second, whole] of [[0, 2], [1, -7], [2, 10], [3, 10]] as const)
      assert.ok(Math.abs(parts.reduce((sum, curve) => sum + evaluate(curve, second), 0) - whole) < 1e-9);
  });

  test("a root is laid in the world and turns by the shortest way", (): void => {
    const place = (x: number, angle: number, side: number) => ({
      position: { x, y: 0, z: 0 }, rotation: { x: 0, y: side * Math.sin(angle / 2), z: 0, w: side * Math.cos(angle / 2) },
    });
    // The second and the third attitude are stated by the opposite numbers.
    const [piece] = acceptStaged(AutoMovieKinematicsBaseLaying.lay({
      ...stageBases([FOUR_LEGGED_RIG], [[]], [{ from: 0, to: 4, keys: [], root: [[0, place(0, 0, 1)], [2, place(1, 0.5, -1)], [4, place(2, 1, -1)]] }], 4), carried: [],
    }));
    assert.ok(piece?.place && piece.attitude && piece.holder === -1);
    const turn = new Float64Array(4);
    for (let step: number = 0; step <= 40; step += 1) {
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(piece.attitude, step / 10, "right", turn);
      const angle: number = 2 * Math.atan2(turn[1] ?? Number.NaN, turn[3] ?? Number.NaN);
      assert.ok(angle > -1e-9 && angle < 1 + 1e-9);
      assert.ok(Math.abs(evaluate(piece.place, step / 10) - 2 * angle) < 0.05);
    }
  });
});
