import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieRigSolid,
  IAutoMovieStagedCurve,
  IAutoMovieStaging,
  IAutoMovieStagingBase,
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
import { drawFollowers } from "../internal/test/drawFollowers";
import { readStaged } from "../internal/test/readStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { stageBases } from "../internal/test/stageBases";

type IPlainBase = stageBases.IPlainBase;
import { AutoMovieKinematicsBaseLaying } from "./AutoMovieKinematicsBaseLaying";
import { AutoMovieKinematicsEasedStep } from "./AutoMovieKinematicsEasedStep";
import { AutoMovieKinematicsPhaseCut } from "./AutoMovieKinematicsPhaseCut";

const at = (curve: IAutoMovieStagedCurve, second: number, side: "left" | "right" = "right"): readonly [value: number, rate: number] => {
  const [value, rate] = [new Float64Array(curve.width), new Float64Array(curve.width)];
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, value, rate);
  return [value[0]!, rate[0]!];
};
const evaluate = (curve: IAutoMovieStagedCurve, second: number): number => at(curve, second)[0];
const lift: IAutoMovieStaging = {
  ...EXCAVATOR_DIGS_STAGING,
  statements: [
    ...EXCAVATOR_DIGS_STAGING.statements.filter((statement) => statement.type === "instant"),
    {
      type: "base", id: "raise", body: "excavator", pace: { type: "keyed" },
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

  test("revising a keyed lift shares unchanged curves and follows an edit and its undo", () => {
    const request = (end: number) => {
      const staging = acceptStaged(readStaged({
        ...lift,
        statements: lift.statements.map((one): IAutoMovieStagingStatement => one.type !== "base" ? one : {
          ...one, keys: one.keys.map((key, i) => !i ? key : { ...key, values: [{ of: "boom", value: end, rate: 0 }] }),
        }),
      }));
      const seconds = Float64Array.from(staging.moments, (moment, i) => !i ? 0 : moment.second ?? 6);
      const schedule = acceptStaged(AutoMovieKinematicsPhaseCut.cut({ staging, seconds, missed: [] }));
      return { staging, schedule, carried: [] };
    };
    const original = request(-50);
    const first = acceptStaged(AutoMovieKinematicsBaseLaying.revise(original, undefined));
    assert.ok(first.curves.length);
    const same = acceptStaged(AutoMovieKinematicsBaseLaying.revise(original, first));
    for (const [i, row] of same.curves.entries()) assert.equal(row.curve, first.curves[i]!.curve);
    const edited = request(-40);
    const changed = acceptStaged(AutoMovieKinematicsBaseLaying.revise(edited, same));
    assert.deepEqual(changed.pieces, acceptStaged(AutoMovieKinematicsBaseLaying.lay(edited)));
    assert.notDeepEqual(changed.pieces, first.pieces);
    assert.deepEqual(acceptStaged(AutoMovieKinematicsBaseLaying.revise(original, changed)), first);

    // Demand pruning skips unrequested bodies (body 1 curves stay null) and matches fresh lay across edit/restore.
    const demanded = acceptStaged(AutoMovieKinematicsBaseLaying.lay({
      ...original,
      demand: {
        unknowns: [{ unknown: { body: 0, root: true, coordinates: new Int32Array(0) }, from: 0, to: 1 }],
        statements: new Int32Array(0),
        unread: new Int32Array(0),
      },
    }));
    const skippedBody1 = demanded.find((one) => one.body === 1);
    assert.ok(skippedBody1 !== undefined);
    assert.ok(skippedBody1.coordinates.every((curve) => curve === null));
    const laidOriginal = acceptStaged(AutoMovieKinematicsBaseLaying.lay(original));
    const laidEdited = acceptStaged(AutoMovieKinematicsBaseLaying.lay(edited));
    const laidRestored = acceptStaged(AutoMovieKinematicsBaseLaying.lay(original));
    assert.notDeepEqual(laidEdited, laidOriginal);
    assert.deepEqual(laidRestored, laidOriginal);
  });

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

  test("a base that begins away from the start jumps, which is told, and with a ramp it takes over", (): void => {
    const apart = (ramp?: IAutoMovieStagingBase["ramp"]): IAutoMovieStaging => ({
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
    const jumped = AutoMovieKinematicsBaseLaying.lay({ staging, schedule, carried: [] });
    refuseStaged(jumped);
    const played = jumped.value.find((one) => one.body === 1)?.coordinates[1];
    assert.ok(played && Math.abs(evaluate(played, 0) + 30) < 1e-9 && Math.abs(evaluate(played, 4) + 50) < 1e-9);
    const boom = lay(apart(1), seconds).find((one) => one.body === 1)?.coordinates[1];
    assert.ok(boom);
    assert.ok(Math.abs(evaluate(boom, 0) + 20) < 1e-9);
    assert.ok(Math.abs(evaluate(boom, 2) + 40) < 1e-9);
    // Seconds and the moment that comes after them say the same.
    assert.deepEqual(lay(apart({ type: "instant", id: "turned" }), seconds), lay(apart(4), seconds));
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
    const pieces = lay(declared, ({ moments }) => {
      const second = (index: number): number => {
        const { between, second: stated, statement } = moments[index]!;
        if (between !== null) return (1 - between.share) * second(between.from) + between.share * second(between.to);
        if (index === 0 || stated !== null) return stated ?? 0;
        return Math.min(2.1, 0.7 * (statement?.passes[0] ?? 3) + (statement?.path.at(-1)?.endsWith("-up") ? 0.3 : 0));
      };
      return Float64Array.from(moments, (_, index) => second(index));
    });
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
  /** Before its first knot a curve has no rate, so only the knots between the ends can jump. */
  const smooth = (curve: IAutoMovieStagedCurve): void => {
    for (const second of curve.times.subarray(1, -1)) {
      const [before, after] = [at(curve, second, "left"), at(curve, second)];
      assert.ok(Math.abs(before[0] - after[0]) < 1e-9 && Math.abs(before[1] - after[1]) < 1e-9, `a jump at ${second} s`);
    }
  };

  test.each([8, 16])("a keyed base keeps both sides of %i consecutive steps", (count) => {
    each((value, lay) => {
      let reads = 0;
      const keys: IPlainBase["keys"] = Array.from({ length: count + 1 }, (_, second) => {
        const after = value(second, 0)[0]!;
        if (!second) return [second, [after]];
        const key = {
          ...after,
          get incoming() {
            ++reads;
            return { value: second - 1, rate: 0 };
          },
        };
        return [second, [key]];
      });
      const curve = only(lay(value(0, 0), [{ from: 0, to: count, keys }], count));
      assert.equal(curve.times.length, count + 1);
      for (let i = 1; i <= count; ++i) {
        assert.deepEqual(at(curve, i - 0.0005), [i - 1, 0]);
        assert.deepEqual(at(curve, i, "left"), [i - 1, 0]);
        assert.deepEqual(at(curve, i), [i, 0]);
      }
      assert.deepEqual(at(curve, count + 1), [count, 0]);
      assert.ok(reads >= count && reads <= 2 * count, String(reads));
    });
  });

  test("a step carries independent tangents and holds its final outgoing value", () => {
    each((value, lay) => {
      const cut = { ...value(7, -2)[0]!, incoming: { value: 1, rate: 1 } };
      const last = { ...value(9, 0)[0]!, incoming: { value: 5, rate: -2 } };
      const curve = only(lay(value(0, 1), [{
        from: 0, to: 2, keys: [[0, value(0, 1)], [1, [cut]], [2, [last]]],
      }], 3));
      assert.deepEqual(at(curve, 0.5), [0.5, 1]);
      assert.deepEqual(at(curve, 1, "left"), [1, 1]);
      assert.deepEqual(at(curve, 1), [7, -2]);
      assert.deepEqual(at(curve, 1.5), [6, -2]);
      assert.deepEqual(at(curve, 2, "left"), [5, -2]);
      assert.deepEqual(at(curve, 2.5), [9, 0]);
    });
  });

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

  test("a small difference runs out until the next key, a large one and two bases at one time are told and played", (): void => {
    each((value, lay) => {
      const base = (first: number): IPlainBase => ({ from: 0, to: 4, keys: [[0, value(first)], [2, value(8)], [4, value(20)]] });
      const curve = only(lay(value(0), [base(0.05)], 5));
      smooth(curve);
      assert.ok(evaluate(curve, 0) === 0 && Math.abs(evaluate(curve, 2) - 8) < 1e-9);
      assert.ok(Math.abs(at(curve, 3)[0] - evaluate(only(lay(value(0.05), [base(0.05)], 5)), 3)) < 1e-9);
      const played = (result: ReturnType<typeof lay>): IAutoMovieStagedCurve => {
        assert.equal(refuseStaged(result).length, 1);
        return (result.value[0]?.coordinates ?? []).find((one) => one !== null)!;
      };
      assert.ok(evaluate(played(lay(value(0), [base(1)], 5)), 0) === 1);
      const later = played(lay(value(0), [{ ...base(1), from: 1, keys: [[1, value(1)], [2, value(8)], [4, value(20)]] }], 5));
      assert.ok(evaluate(later, 0.5) === 0 && evaluate(later, 1) === 1 && at(later, 1, "left")[0] === 0);
      const both = played(lay(value(0), [base(0), { from: 3, to: 5, keys: [[3, value(12)], [5, value(20)]] }], 5));
      const first = only(lay(value(0), [base(0)], 5));
      for (const second of [1, 3, 3.5, 3.9]) assert.ok(Math.abs(evaluate(both, second) - evaluate(first, second)) < 1e-9);
      assert.ok(Math.abs(evaluate(both, 4.5) - 18.75) < 1e-9 && Math.abs(evaluate(both, 5) - 20) < 1e-9);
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

  test("a share goes to its parts by the least sum of their comfort, and in even parts where one states none", (): void => {
    const bend = (value: number): readonly Value[] => [{ of: "back-side", value }];
    const eased = (above: readonly [number, number | null]): IAutoMovieRig => ({
      ...FOUR_LEGGED_RIG,
      shares: [{ id: "back-side", parts: [{ coordinate: { of: "loin", axis: "side" } }, { coordinate: { of: "chest", axis: "side" } }] }],
      joints: FOUR_LEGGED_RIG.joints?.map((joint) => {
        const cost: number | null | undefined = joint.id === "loin" ? above[0] : joint.id === "chest" ? above[1] : null;
        return joint.motion.type !== "axes" || typeof cost !== "number"
          ? joint
          : { ...joint, motion: { ...joint.motion, axes: joint.motion.axes.map((axis) => ({ ...axis, comfort: { type: "square" as const, below: cost, above: cost } })) } };
      }),
    });
    const lay = (rig: IAutoMovieRig) => AutoMovieKinematicsBaseLaying.lay({
      ...stageBases([rig], [[]], [{ from: 0, to: 4, keys: [[0, bend(0)], [2, bend(6)], [4, bend(18)]] }], 4), carried: [],
    });
    const [loin, chest] = (acceptStaged(lay(eased([1, 3])))[0]?.coordinates ?? []).filter((curve) => curve !== null);
    assert.ok(loin && chest);
    // Both slopes are one where the parts stand as 3 to 1. At 18 the first one meets its range of 12.
    for (const [second, part, other] of [[0, 0, 0], [2, 4.5, 1.5], [4, 12, 6]] as const)
      assert.ok(Math.abs(evaluate(loin, second) - part) < 1e-9 && Math.abs(evaluate(chest, second) - other) < 1e-9);
    const uneased = lay(eased([1, null]));
    refuseStaged(uneased);
    const even = (uneased.value[0]?.coordinates ?? []).filter((curve) => curve !== null);
    assert.ok(even.length === 2 && even.every((curve) => Math.abs(evaluate(curve, 2) - 3) < 1e-9));
  });

  test("an even base keeps one speed between its ramps, also out of another movement", (): void => {
    each((value, lay) => {
      const keys = [[0, value(0)], [4, value(12)]] as const;
      const curve = only(lay(value(0), [{ from: 0, to: 4, pace: { type: "even", ramp: 1 }, keys }], 5));
      smooth(curve);
      const steady: number = at(curve, 2)[1];
      for (const second of [1, 1.5, 2.7, 3]) assert.ok(Math.abs(at(curve, second)[1] - steady) < 1e-9);
      assert.ok(Math.abs(evaluate(curve, 4) - 12) < 1e-9 && at(curve, 0)[1] === 0 && at(curve, 4, "left")[1] === 0);

      // It comes with a speed the other way, which has run out after the ramp.
      const turned = only(lay(value(0, -3), [{ from: 0, to: 4, pace: { type: "even", ramp: 1 }, keys: [[0, value(0)], [4, value(12)]] }], 5));
      smooth(turned);
      assert.ok(Math.abs(at(turned, 0)[1] + 3) < 1e-9 && evaluate(turned, 0.2) < 0);
      assert.ok(Math.abs(at(turned, 1.2)[1] - at(turned, 2.9)[1]) < 1e-9);
      assert.ok(Math.abs(evaluate(turned, 4) - 12) < 1e-9);
      refuseStaged(lay(value(0, -3), [{ from: 0, to: 4, pace: { type: "even", ramp: 0 }, keys: [[0, value(0)], [4, value(12)]] }], 5));
    });
  });

  test("a fastest base keeps the limits, brakes before it turns back and meets its key without a limit or time too", (): void => {
    each((value, lay, { acceleration }) => {
      const run = (start: number, seconds: number, pace: IPlainBase["pace"]) =>
        lay(value(0, start), [{ from: 0, to: seconds, pace, keys: [[0, value(0)], [seconds, value(9)]] }], seconds + 1);
      const limited = { type: "fastest", acceleration: 20, braking: 10 } as const;
      for (const start of [0, 6, -6]) {
        const curve = only(run(start, 4, limited));
        for (const second of curve.times) assert.ok(Math.abs(evaluate(curve, second - 1e-9) - evaluate(curve, second)) < 1e-6);
        for (let step: number = 1; step < 400; step += 1) {
          const gain: number = (at(curve, step / 100)[1] - at(curve, step / 100 - 0.01)[1]) / 0.01;
          assert.ok(Math.abs(gain) <= 20 + 1e-6, `${gain} at ${step / 100} s`);
        }
        assert.ok(Math.abs(evaluate(curve, 4) - 9) < 1e-9 && Math.abs(at(curve, 0)[1] - start) < 1e-9);
      }
      const meets = (result: ReturnType<typeof run>, second: number): void => {
        refuseStaged(result);
        const curve = (result.value[0]?.coordinates ?? []).find((one) => one !== null)!;
        assert.ok(Math.abs(evaluate(curve, second) - 9) < 1e-9);
      };
      meets(run(0, 0.5, limited), 0.5);
      meets(run(-6, 0.3, limited), 0.3);
      if (acceleration === null) meets(run(0, 4, { type: "fastest" }), 4);
      else only(run(0, 4, { type: "fastest" }));
    });
  });

  test("a damped base never passes its key and takes up the speed that is there", (): void => {
    each((value, lay) => {
      for (const start of [0, 4, -4]) {
        const curve = only(lay(value(0, start), [{ from: 0, to: 6, pace: { type: "damped", frequency: 0.5 }, keys: [[0, value(0)], [6, value(10)]] }], 7));
        const pull: number = Math.PI;
        for (let step: number = 0; step <= 50; step += 1) {
          const second: number = step / 10;
          const wanted: number = 10 - (10 + (pull * 10 - start) * second) * Math.exp(-pull * second);
          assert.ok(Math.abs(evaluate(curve, second) - wanted) < 0.1, `${evaluate(curve, second)} for ${wanted} at ${second} s`);
          assert.ok(evaluate(curve, second) <= 10 + 1e-9);
        }
        assert.ok(Math.abs(at(curve, 0)[1] - start) < 1e-6 && Math.abs(evaluate(curve, 6) - 10) < 1e-9);
      }
    });
    // Damped pace meets the explicit staging tolerance tightly and refuses incompatible end rates or tight unresolvable tolerances with a finding.
    const tightStaging = stageBases(
      [EXCAVATOR_RIG],
      [[{ of: "boom", value: 0, rate: 4 }]],
      [{ from: 0, to: 6, pace: { type: "damped", frequency: 0.5 }, keys: [[0, [{ of: "boom", value: 0 }]], [6, [{ of: "boom", value: 10 }]]] }],
      7,
    );
    const angleTol: number = tightStaging.staging.staging.tolerance.angle;
    const [tightPiece] = acceptStaged(AutoMovieKinematicsBaseLaying.lay({ ...tightStaging, carried: [] }));
    const tightCurve = tightPiece!.coordinates.find((one) => one !== null)!;
    const pull: number = Math.PI;
    for (let step: number = 0; step <= 120; step += 1) {
      const second: number = step / 20;
      const wanted: number = 10 - (10 + (pull * 10 - 4) * second) * Math.exp(-pull * second);
      assert.ok(
        Math.abs(evaluate(tightCurve, second) - wanted) <= angleTol,
        `err ${Math.abs(evaluate(tightCurve, second) - wanted)} > angleTol ${angleTol} at ${second} s`,
      );
    }
    const refused = AutoMovieKinematicsBaseLaying.lay({
      ...stageBases(
        [EXCAVATOR_RIG],
        [[{ of: "boom", value: 0 }]],
        [{ from: 0, to: 2, pace: { type: "damped", frequency: 2 }, keys: [[0, [{ of: "boom", value: 0 }]], [2, [{ of: "boom", value: 8, rate: 5 }]]] }],
        3,
      ),
      carried: [],
    });
    assert.equal(refused.success, false);
    assert.ok(refused.errors.length > 0);
  });

  test("a rate at a key is met by the paces that can end with one", (): void => {
    each((value, lay) => {
      const curve = only(lay(value(0), [{ from: 0, to: 6, pace: { type: "even", ramp: 0.5 }, keys: [[0, value(0)], [2, value(8, 5)], [6, value(20)]] }], 6));
      smooth(curve);
      assert.ok(Math.abs(evaluate(curve, 2) - 8) < 1e-9 && Math.abs(at(curve, 2)[1] - 5) < 1e-9);
      refuseStaged(lay(value(0), [{ from: 0, to: 2, pace: { type: "even", ramp: 0.5 }, keys: [[0, value(0)], [2, value(8, -5)]] }], 6));
      refuseStaged(lay(value(0), [{ from: 0, to: 2, pace: { type: "damped", frequency: 2 }, keys: [[0, value(0)], [2, value(8, 5)]] }], 6));
    });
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
      const angle: number = 2 * Math.atan2(turn[1]!, turn[3]!);
      assert.ok(angle > -1e-9 && angle < 1 + 1e-9);
      assert.ok(Math.abs(evaluate(piece.place, step / 10) - 2 * angle) < 0.05);
    }
  });
});

describe("A root that a frame or a way carries", (): void => {
  const LEVEL = { x: 0, y: 0, z: 0, w: 1 };
  const read = (curve: IAutoMovieStagedCurve | null | undefined, second: number): readonly number[] => {
    assert.ok(curve);
    const value = new Float64Array(curve.width);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, "right", value);
    return Array.from(value);
  };
  /** The house of a machine turns, and a second body keeps its place in the axes of the house. */
  const house = (body: number, link: number): IAutoMovieResolvedFrame => ({ type: "fixed", body, link, site: -1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: LEVEL } });
  const slew = (value: number) => [{ of: "slew", value }];

  test("it stays where it is stated in a link that turns, and is let go behind its base", (): void => {
    const place = { position: { x: 3, y: -0.8, z: 0 }, rotation: LEVEL };
    const declared = stageBases([EXCAVATOR_RIG, FOUR_LEGGED_RIG], [slew(0), []], [
      // The body that is carried is stated first and laid behind the other one.
      { body: 1, from: 0, to: 2, keys: [], in: house(0, 1), root: [[0, place], [2, place]] },
      { body: 0, from: 0, to: 4, keys: [[0, slew(0)], [4, slew(80)]] },
    ], 6);
    // The place of a body that may still be moved is not known yet, so nothing can be laid in it.
    const unplaced = AutoMovieKinematicsBaseLaying.lay({ ...declared, carried: [] });
    refuseStaged(unplaced);
    assert.ok(unplaced.value.length === 2 && unplaced.value[0]?.coordinates[0]);
    const { staging } = declared;
    const pieces = acceptStaged(AutoMovieKinematicsBaseLaying.lay({
      ...declared, staging: { ...staging, bodies: staging.bodies.map((one, body) => ({ ...one, fixed: body === 0 })) }, carried: [],
    }));
    assert.deepEqual(pieces.map(({ body }) => body), [0, 1]);
    const turns = pieces[0]?.coordinates[0];
    assert.ok(turns);
    for (let step: number = 0; step <= 20; step += 1) {
      const second: number = step / 10;
      const angle: number = (evaluate(turns, second) * Math.PI) / 180;
      const [x, y, z] = read(pieces[1]?.place, second);
      assert.ok(Math.hypot(x! - 3 * Math.cos(angle), y!, z! + 3 * Math.sin(angle)) < 0.001, `${x}, ${y}, ${z} at ${second} s`);
      const [, half, , rest] = read(pieces[1]?.attitude, second);
      assert.ok(Math.abs(2 * Math.atan2(half!, rest!) - angle) < 0.002);
    }
    // It comes to rest in the world, while the house turns on.
    const [last, before] = [read(pieces[1]?.place, 6), read(pieces[1]?.place, 5)];
    assert.ok(last.every((value, c) => Math.abs(value - before[c]!) < 1e-9));
    assert.ok(Math.hypot(last[0]! - 3 * Math.cos((80 * Math.PI) / 180), last[2]! + 3 * Math.sin((80 * Math.PI) / 180)) > 0.5);
  });

  test("a root on a surface without a bound is told once for its place and once for its attitude, and one on a box is not", (): void => {
    const [HALF, HIGH]: readonly [number, number] = [4, 0.5];
    const named = { id: "top", material: "wood", transform: { position: { x: 0, y: -HIGH, z: 0 }, rotation: LEVEL } };
    const deckOf = (solid: IAutoMovieRigSolid): IAutoMovieRig => ({
      type: "rig", id: "deck", materials: [{ id: "wood", friction: 0.5 }], links: [{ id: "deck", mass: null, solids: [solid] }],
    });
    const corners = [-HALF, HALF].flatMap((x) => [-HIGH, HIGH].flatMap((y) => [-HALF, HALF].map((z) => ({ x, y, z }))));
    // It is read 2 m above the deck, 1 m beside its middle, and laid down onto its top at 0 m.
    const onto: IAutoMovieResolvedFrame = {
      type: "derived", rule: { type: "projected", from: { type: "body", body: "body-0" }, onto: ["body-0"] },
      of: [{ type: "fixed", body: 0, link: 0, site: -1, transform: { position: { x: 1, y: 2, z: 0 }, rotation: LEVEL } }],
      bodies: Int32Array.of(0), statements: new Int32Array(0), moment: -1,
    };
    const at = (x: number) => ({ position: { x, y: 0, z: 0 }, rotation: LEVEL });
    const ride = (solid: IAutoMovieRigSolid) => {
      const answer = AutoMovieKinematicsBaseLaying.lay({
        ...stageBases([deckOf(solid), FOUR_LEGGED_RIG], [[], []], [
          { body: 0, from: 0, to: 2, keys: [], root: [[0, at(0)], [2, at(1)]] },
          { body: 1, from: 0, to: 2, keys: [], in: onto, root: [[0, at(2)], [2, at(2)]] },
        ], 2), carried: [],
      });
      const [deck, rider] = acceptStaged(answer);
      for (let step: number = 0; step <= 20; ++step) {
        const [[x], [there, y, z]] = [read(deck?.place, step / 10), read(rider?.place, step / 10)];
        assert.ok(Math.hypot(there! - x! - 3, y!, z!) < 0.001, `${there} beside ${x} at ${step / 10} s`);
      }
      return answer.warnings ?? [];
    };
    assert.deepEqual(ride({ ...named, kind: "box", halfExtents: { x: HALF, y: HIGH, z: HALF } }), []);
    const told = ride({ ...named, kind: "hull", points: corners });
    assert.deepEqual(told.map(({ kind, value }) => [kind, value]), [["undecided", "0 to 2 s"], ["undecided", "0 to 2 s"]]);
    for (const track of ["the place of body-1", "the attitude of body-1"])
      assert.equal(told.filter(({ reason }) => reason.includes(track)).length, 1, track);
  });

  test("roots that follow each other or themselves are told, and every body is laid", (): void => {
    const place = { position: { x: 0, y: 0, z: 0 }, rotation: LEVEL };
    const follows = (body: number, other: number) => ({ body, from: 0, to: 2, ramp: 1, keys: [], in: house(other, 0), root: [[0, place], [2, place]] as const });
    const ring = AutoMovieKinematicsBaseLaying.lay({ ...stageBases([EXCAVATOR_RIG, EXCAVATOR_RIG], [[], []], [follows(0, 1), follows(1, 0)], 3), carried: [] });
    refuseStaged(ring);
    assert.deepEqual(ring.value.map(({ body }) => body), [0, 1]);
    const alone = AutoMovieKinematicsBaseLaying.lay({ ...stageBases([EXCAVATOR_RIG], [[]], [follows(0, 0)], 3), carried: [] });
    refuseStaged(alone);
    assert.equal(alone.value.length, 1);
  });

  test("a base is carried along the way of its body, and one with a frame is not", (): void => {
    const side: number = Math.SQRT1_2;
    // It goes 1 m/s toward +X and looks there, so what is forward on the way is +X in the world.
    const way: IAutoMovieResolvedPieces = {
      body: 0, interval: { start: 0, end: 6 }, holder: -1, coordinates: EXCAVATOR_RIG.joints!.map(() => null), still: Float64Array.of(0, 0, 90, 0),
      place: { kind: "place", width: 3, times: Float64Array.of(0, 6), coefficients: Float64Array.of(0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0) },
      attitude: { kind: "attitude", width: 4, times: Float64Array.of(0, 6), coefficients: Float64Array.of(0, 0, 0, 0, side, 0, 0, 0, 0, 0, 0, 0, side, 0, 0, 0) },
    };
    // The body begins level in the world.
    const back = { x: 0, y: -side, z: 0, w: side };
    const ahead = (z: number) => ({ position: { x: 0, y: 0, z }, rotation: back });
    const [on] = acceptStaged(AutoMovieKinematicsBaseLaying.lay({
      ...stageBases([EXCAVATOR_RIG], [[]], [{ from: 1, to: 3, keys: [], in: null, root: [[1, ahead(0)], [3, ahead(2)]] }], 6), carried: [way],
    }));
    for (const [second, x] of [[0, 0], [1, 1], [2, 3], [3, 5], [5, 7]] as const) {
      const [there, y, z] = read(on?.place, second);
      assert.ok(Math.hypot(there! - x, y!, z!) < 0.001, `${there} for ${x} at ${second} s`);
      const [a, b, c, d] = read(on?.attitude, second);
      assert.ok(Math.hypot(a!, b!, c!) < 0.001 && Math.abs(Math.abs(d!) - 1) < 0.001);
    }
    const stays = { position: { x: 2, y: 0, z: 0 }, rotation: LEVEL };
    const world = stageBases([EXCAVATOR_RIG], [[]], [{ from: 2, to: 4, keys: [], root: [[2, stays], [4, stays]] }], 6);
    const [off] = acceptStaged(AutoMovieKinematicsBaseLaying.lay({ ...world, carried: [way] }));
    // Without a ramp it stops within the time to its next key, and there it stands in the world.
    assert.ok(Math.abs(read(off?.place, 1)[0]! - 1) < 0.001 && Math.abs(read(off?.place, 4)[0]! - 2) < 0.001);
    const [alone] = acceptStaged(AutoMovieKinematicsBaseLaying.lay({ ...stageBases([EXCAVATOR_RIG], [[]], [], 6), carried: [way] }));
    assert.ok(alone?.place === way.place && alone.attitude === way.attitude);
  });
});

describe("Coordinates that follow a crank or the swing of a ball", (): void => {
  const crank = (value: number) => [{ of: "crank", value }];

  test("a slide follows its crank and a collar the swing of a ball, within the tolerance and without a jump", (): void => {
    const mast = (x: number, y: number) => [{ of: "mast", axis: "x", value: x }, { of: "mast", axis: "y", value: y }];
    const [piece] = acceptStaged(AutoMovieKinematicsBaseLaying.lay({
      ...stageBases([drawFollowers()], [[]], [
        { from: 0, to: 4, keys: [[0, mast(0, 0)], [2, mast(60, 40)], [4, mast(0, 0)]] },
        { from: 0, to: 4, keys: [[0, crank(0)], [4, crank(400)]] },
      ], 5), carried: [],
    }));
    const [x, y, , collar, turn, piston] = piece?.coordinates ?? [];
    assert.ok(x && y && collar && turn && piston);
    for (let step: number = 0; step <= 250; step += 1) {
      const second: number = step / 50;
      // The length of the rotation vector is the angle by which the mast leans.
      const lean: number = Math.hypot(evaluate(x, second), evaluate(y, second));
      const angle: number = (evaluate(turn, second) * Math.PI) / 180;
      assert.ok(Math.abs(evaluate(collar, second) - Math.max(0, (lean - 30) / 2)) < 0.1, `the collar at ${second} s`);
      const place: number = 0.05 * Math.cos(angle) + Math.sqrt(0.15 ** 2 - (0.05 * Math.sin(angle)) ** 2) - 0.2;
      assert.ok(Math.abs(evaluate(piston, second) - place) < 0.001, `the piston at ${second} s`);
    }
    for (const curve of [collar, piston])
      for (const second of curve.times) {
        const [left, right] = [at(curve, second, "left"), at(curve, second, "right")];
        assert.ok(Math.abs(left[0] - right[0]) < 1e-9 && Math.abs(left[1] - right[1]) < 1e-6, `a jump at ${second} s`);
      }
  });
});

describe("Coordinates that follow others", (): void => {
  const LEVEL = { x: 0, y: 0, z: 0, w: 1 };
  const at = (y: number, z: number) => ({ x: 0, y, z });
  const axis = (motion: "turn" | "slide", least: number, most: number) => ({
    type: "axes" as const,
    axes: [{ id: "only", motion, direction: motion === "turn" ? { x: 1, y: 0, z: 0 } : { x: 0, y: 0, z: 1 }, range: { least, most }, rest: 0 }],
  });
  const open = { type: "open" } as const;
  const hold = { x: open, turnX: open, turnY: open, turnZ: open };
  /**
   * A crank with a rod to a rocker of its own length, a cylinder that pushes the crank, a cam
   * by a table and a wheel by a sum. All pins are parallel.
   *
   * @param turned Whether the ring of the cylinder is stated from the other side.
   */
  const linkage = (turned: boolean): IAutoMovieRig => {
    const joint = (id: string, parent: string, position: ReturnType<typeof at>, motion: ReturnType<typeof axis>) => ({ id, parent, child: id, frame: { position, rotation: LEVEL }, motion });
    const pin = (id: string, link: string, position: ReturnType<typeof at>) => ({ id, on: { type: "link" as const, id: link, frame: { position, rotation: LEVEL } }, surface: { type: "point" as const }, material: "steel" });
    return {
      type: "rig", id: "linkage", materials: [{ id: "steel", friction: 0.5 }],
      links: ["ground", "crank", "coupler", "rocker", "barrel", "rod", "cam", "wheel"].map((id) => ({ id, mass: null, solids: [] })),
      joints: [
        joint("crank", "ground", at(0, 0), axis("turn", -60, 60)), joint("coupler", "crank", at(1, 0), axis("turn", -90, 90)),
        joint("rocker", "ground", at(0, 3), axis("turn", -90, 90)), joint("barrel", "ground", at(1, -2), axis("turn", -90, 90)),
        joint("rod", "barrel", at(0, 0), axis("slide", -1, 3)), joint("cam", "ground", at(0, 0), axis("turn", -90, 90)),
        joint("wheel", "ground", at(0, 0), axis("turn", -360, 360)),
      ],
      sites: [pin("couplerTip", "coupler", at(0, 3)), pin("rockerTip", "rocker", at(1, 0)), pin("rodTip", "rod", at(0, 2)), pin("crankTip", "crank", at(1, 0))],
      couplings: [
        { type: "loop", id: "bars", a: "couplerTip", b: "rockerTip", hold },
        { type: "loop", id: "cylinder", a: turned ? "rodTip" : "crankTip", b: turned ? "crankTip" : "rodTip", hold },
        { type: "table", id: "lifts", leader: { of: "crank" }, follower: { of: "cam" }, rows: [[-60, 0], [0, 0], [30, 15], [60, 15]].map(([leader, follower]) => ({ leader: leader!, follower: follower! })) },
        { type: "sum", id: "gear", range: { least: 0, most: 0 }, terms: [{ coordinate: { of: "wheel" }, factor: 1 }, { coordinate: { of: "crank" }, factor: -2 }] },
      ],
    };
  };
  const crank = (value: number) => [{ of: "crank", value }];
  const swing: IPlainBase = { from: 0, to: 4, keys: [[0, crank(0)], [2, crank(50)], [4, crank(-40)]] };

  test("a table, a sum and two rings are met all the time and without a jump", (): void => {
    for (const turned of [false, true]) {
      const [piece] = acceptStaged(AutoMovieKinematicsBaseLaying.lay({ ...stageBases([linkage(turned)], [[]], [swing], 5), carried: [] }));
      const [leads, coupler, rocker, barrel, rod, cam, wheel] = piece?.coordinates ?? [];
      assert.ok(leads && coupler && rocker && barrel && rod && cam && wheel);
      for (let step: number = 0; step <= 250; step += 1) {
        const second: number = step / 50;
        const turn: number = evaluate(leads, second);
        const angle: number = (turn * Math.PI) / 180;
        // The bars are a parallelogram, and the cylinder ends where the crank does.
        const [up, forth]: readonly [number, number] = [Math.cos(angle) - 1, Math.sin(angle) + 2];
        const wanted: readonly number[] = [-turn, turn, (Math.atan2(-up, forth) * 180) / Math.PI, Math.hypot(up, forth) - 2, Math.min(15, Math.max(0, turn / 2)), 2 * turn];
        for (const [index, curve] of [coupler, rocker, barrel, rod, cam, wheel].entries())
          assert.ok(Math.abs(evaluate(curve, second) - wanted[index]!) < (index === 3 ? 0.001 : index === 4 ? 0.06 : 0.05), `follower ${index} at ${second} s`);
      }
      for (const curve of [coupler, rocker, barrel, rod, cam, wheel])
        for (const second of curve.times) {
          const sides = (["left", "right"] as const).map((side) => {
            const [value, rate] = [new Float64Array(1), new Float64Array(1)];
            AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, value, rate);
            return [value[0]!, rate[0]!] as const;
          });
          assert.ok(Math.abs(sides[0]![0] - sides[1]![0]) < 1e-9 && Math.abs(sides[0]![1] - sides[1]![1]) < 1e-6, `a jump at ${second} s`);
        }
    }
  });

  test("a follower that a base names or that starts elsewhere is left as it is stated", (): void => {
    const [named] = acceptStaged(AutoMovieKinematicsBaseLaying.lay({
      ...stageBases([linkage(false)], [[]], [swing, { from: 0, to: 4, keys: [[0, [{ of: "cam", value: 5 }]], [4, [{ of: "cam", value: 9 }]]] }], 5), carried: [],
    }));
    const cam = named?.coordinates[5];
    assert.ok(cam && Math.abs(evaluate(cam, 0) - 5) < 1e-9 && Math.abs(evaluate(cam, 4) - 9) < 1e-9);
    const [started] = acceptStaged(AutoMovieKinematicsBaseLaying.lay({
      ...stageBases([linkage(false)], [[{ of: "wheel", value: 7 }]], [swing], 5), carried: [],
    }));
    assert.ok(started?.coordinates[6] === null && started.still[6] === 7);
  });

  test("nothing moves without a base, and a follower takes the value of what stands", (): void => {
    const [piece] = acceptStaged(AutoMovieKinematicsBaseLaying.lay({
      ...stageBases([linkage(false)], [crank(30)], [{ from: 0, to: 2, keys: [[0, crank(30)], [2, crank(30)]] }], 3), carried: [],
    }));
    assert.ok(piece?.coordinates.every((curve) => curve === null));
    for (const [index, value] of [[0, 30], [1, -30], [2, 30], [5, 15], [6, 60]] as const) assert.ok(Math.abs(piece.still[index]! - value) < 1e-9);
  });
});
