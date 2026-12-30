import type { IAutoMovieResolvedStatement, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readJointValues } from "../frame-moving/readJointValues";
import { readPose } from "../frame-moving/readPose";
import { keyedWay } from "../least-work/keyedWay";
import { playSteps } from "../leg-solving/playSteps";
import { curveOfKeys } from "../motion-addition/curveOfKeys";
import { cubicFrom } from "../motion-measuring/cubicFrom";
import { askKeys } from "../statement-measuring/askKeys";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import { keyedAt } from "./keyedAt";
import { layKeys } from "./layKeys";
import { prepareKeyed } from "./prepareKeyed";

type IKeys = Extract<IAutoMovieStagingStatement, { readonly type: "keys" }>;

/** What a row for the first hinge of an arm wants at some seconds, where each key is a second, a value and its rate. */
const rowOf = (
  keys: readonly (readonly [second: number, value: number, rate: number | null])[],
  pace: IKeys["pace"],
) => {
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "keyed", end: atMoment("end"),
    bodies: [placeBody("arm", createReachRig("arm", ["x", "x"], 1, 0), {}, true)],
    statements: [
      momentAt("begin", 0), ...keys.map(([second], index) => momentAt(`key${index}`, second)), momentAt("end", 10),
      {
        type: "keys", id: "row", body: "arm", rank: 0, pace,
        keys: keys.map(([, value, rate], index) => ({ at: atMoment(`key${index}`), values: [{ of: "h0", value, ...(rate === null ? {} : { rate }) }] })),
      },
    ],
  });
  const row: IAutoMovieResolvedStatement = timed.staging.statements.find(({ statement }) => statement.id === "row")!;
  return { row, timed };
};

test.each([null, 0, 1])("a retimed key leaves only the final rate %s at the incoming cut", (rate) => {
  const { row, timed } = rowOf([[0, 0, 3], [0.5, 3, 10], [1, 3, rate]], { type: "keyed" });
  const seconds = timed.schedule.seconds.slice();
  seconds[row.moments[1]!] = 1;
  const prepared = prepareKeyed(row, seconds);
  assert.equal(prepared.hasRate(1, 0), rate !== null);
  assert.equal(prepared.hasRate(0.5, 0), false);
  assert.equal(prepareKeyed(row, timed.schedule.seconds).hasRate(0.5, 0), true);
  const statement = timed.staging.statements.indexOf(row);
  const now = {
    body: 0, root: TRIAL_ORIGIN, velocity: null, values: Float64Array.of(0, 0), rates: Float64Array.of(3, 0),
  };
  // An independently solved target supplies 3 degrees/s unless the surviving key states a rate.
  const pose = { bodies: [{ ...now, values: Float64Array.of(3, 0) }] };
  const open = [{ body: 0, root: false, coordinates: Int32Array.of(0) }];
  let bases = 0;
  const laid = layKeys({
    ...timed, schedule: { ...timed.schedule, seconds },
    passes: {
      ...timed.passes,
      layBase(name, props) {
        for (const { statement } of props.staging.statements) {
          assert.equal(statement.type, "base");
          ++bases;
          assert.deepEqual(statement.keys.map(({ values }) => values[0]!.rate), [3, rate ?? 3]);
        }
        return timed.passes.layBase(name, props);
      },
    },
  }, {
    statement, now, coordinates: [0], added: { pieces: [], parts: [] }, start: 0, until: 1, part: "",
    targets: [{
      second: 1, open, laid: open, roots: [], near: pose, starts: () => "given", statements: [statement],
      knot: { second: 1, pose, asked: [], parts: [] },
    }],
  });
  assert.ok(laid.success);
  assert.equal(bases, 1);
  const rates = new Float64Array(2);
  const values = readJointValues(laid.value, 1, "left", rates);
  assert.equal(values[0], 3);
  assert.equal(rates[0], rate ?? 3);
});

test.each([1, -1])("an explicit secant between interior keys stays linear in direction %i", (sign) => {
  const rate = 150 * sign;
  const { timed } = rowOf([[0.6, 0, rate], [1, 60 * sign, rate]], { type: "keyed" });
  let bases = 0;
  const played = playSteps({
    ...timed,
    passes: {
      ...timed.passes,
      layBase: (name, props) => {
        for (const { statement } of props.staging.statements) {
          if (statement.type !== "base") continue;
          ++bases;
          assert.deepEqual(statement.keys.map(({ values }) => values[0]!.rate), [rate, rate]);
        }
        return timed.passes.layBase(name, props);
      },
    },
  }, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null);
  assert.equal(played.type, "played");
  assert.ok(bases > 0);
  for (const second of [0.8, 1, 0.6, 0.7, 0.9]) {
    const pose = readPose({
      ...timed, pieces: played.movement.pieces, bodies: [0], second, side: second === 1 ? "left" : "right",
    });
    assert.ok(pose.success);
    const body = pose.value.bodies[0]!;
    assert.ok(Math.abs(body.values[0]! - rate * (second - 0.6)) < 1e-9, `angle at ${second}`);
    assert.ok(Math.abs(body.rates![0]! - rate) < 1e-9, `rate at ${second}`);
  }
});

test.each([1, -1])("adjacent keyed rows keep their own one-sided rates at a turn %i", (sign) => {
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "turn", end: atMoment("end"),
    bodies: [placeBody("arm", createReachRig("arm", ["x", "x"], 1, 0), {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("middle", 1), momentAt("end", 2),
      ...["forward", "back"].map((id, index): IKeys => ({
        type: "keys", body: "arm", rank: 0, pace: { type: "keyed" }, id,
        keys: ["begin", "middle", "end"].slice(index, index + 2).map((name) => ({
          at: atMoment(name),
          values: [{ of: "h0", value: name === "middle" ? sign * 90 : 0, rate: (index ? -90 : 90) * sign }],
        })),
      })),
    ],
  });
  const played = playSteps(timed, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null);
  assert.equal(played.type, "played");
  for (const [second, side] of [[1.5, "right"], [0.5, "left"], [1, "left"], [1, "right"]] as const) {
    const pose = readPose({ ...timed, pieces: played.movement.pieces, bodies: [0], second, side });
    assert.ok(pose.success);
    const body = pose.value.bodies[0]!;
    const value = body.values[0]!;
    const rate = body.rates![0]!;
    assert.ok(Math.abs(value - sign * (second === 1 ? 90 : 45)) < 1e-9, `angle ${value} at ${second}`);
    assert.ok(Math.abs(rate - sign * (side === "left" ? 90 : -90)) < 1e-9, `rate ${rate} at ${second}`);
  }
});

const wantedOf = (
  keys: Parameters<typeof rowOf>[0],
  pace: IKeys["pace"],
  seconds: readonly number[],
): readonly (readonly [value: number | null, rate: number | null] | null)[] => {
  const { row, timed } = rowOf(keys, pace);
  return seconds.map((second) => {
    const wanted = keyedAt(row, timed.schedule.seconds, second);
    // The row names the first hinge alone, so it never wants anything of the second one.
    assert.equal(wanted.has(1), false);
    const one = wanted.get(0);
    return one === undefined ? null : [one.value, one.rate];
  });
};

const EVEN = [[1, 0, 5], [3, 10, 5]] as const;

describe("What a row of keys wants at a second", (): void => {
  test("three free keys ask for the laid movement on either side of a compatible target", () => {
    for (const unit of [1, 10]) {
      const keys = [0, 1, 2].map((second) => [second, unit * second, null] as const);
      const { row, timed: { schedule: { seconds } } } = rowOf(keys, { type: "keyed" });
      assert.ok(row.statement.type === "keys");
      const shared = { ...row, coordinates: row.coordinates.map((use) => ({
        ...use, coordinates: Int32Array.of(0, 1), shares: Float64Array.of(0.5, 0.5),
      })) };
      const points = keys.map(([second, value]) => ({ second, value: [value], rate: null }));
      const way = keyedWay("scalar", points, [0]).way!;
      const split = keyedWay("scalar", [
        points[0]!, { second: 0.5, value: [0.3125 * unit], rate: [1.125 * unit] }, ...points.slice(1),
      ], [0]).way!;
      const addition = curveOfKeys(keys.map(([second, value, rate]) => ({ second, value, rate })));
      assert.ok(addition && typeof addition !== "number");
      assert.equal(cubicFrom(addition, 0, 0.5)[0], 0.375 * unit);
      for (const [second, x, v] of [[0.5, 0.3125, 1.125], [1, 1, 1.5], [1.5, 1.6875, 1.125]] as const) {
        const value = x * unit;
        const rate = v * unit;
        for (const curve of [way, split])
          assert.deepEqual([...cubicFrom(curve, 0, second).slice(0, 2)], [value, rate]);
        assert.deepEqual(keyedAt(row, seconds, second).get(0), { value, rate: second === 1 ? null : rate });
        assert.deepEqual([...keyedAt(shared, seconds, second).values()],
          [{ value: null, rate: null }, { value: null, rate: null }]);
        for (const resolved of [row, shared])
          for (const side of ["left", "right"] as const) {
            const requests = askKeys(resolved, row.statement, seconds, second, side);
            assert.equal(requests.length, 1);
            assert.deepEqual(requests[0]!.asked, { least: value, most: value, leastRate: rate, mostRate: rate });
          }
      }
    }
  });

  test("one reading visits each key once across repeated activity and value requests", () => {
    for (const n of [16, 32]) {
      const { row, timed } = rowOf(Array.from({ length: n }, (_, i) => [i / 4, i, null] as const), { type: "keyed" });
      assert.ok(row.statement.type === "keys");
      let visits = 0;
      const keys = row.statement.keys.map(({ at, values }) => ({
        at, get values() {
          ++visits;
          return values;
        },
      }));
      const prepared = prepareKeyed({ ...row, statement: { ...row.statement, keys } }, timed.schedule.seconds);
      for (let i = 0; i < n - 1; ++i) {
        const second = (i + 0.5) / 4;
        assert.ok(prepared.has(second));
        assert.equal(prepared.read(i / 4).get(0)?.value, i);
        const x = prepared.read(second).get(0)!.value!;
        assert.ok(i < x && x < i + 1);
      }
      assert.equal(prepared.has(n), false);
      assert.equal(visits, n);
    }
  });

  test("is the value and the rate of its own way between two keys", (): void => {
    // At one even speed the way is a line: 5 degrees a second from 0 at 1 s.
    // From rest to rest over 2 s the cubic 10 (3 u^2 - 2 u^3) stands at 1.5625 after a quarter and at 5 after a half,
    // with the rates 10 (6 u - 6 u^2) / 2, that is 5.625 and 7.5.
    // With the rates 2 and 12 it is 4 u - 2 u^2 + 8 u^3, that is 1 and 2.5, with the rates (4 - 4 u + 24 u^2) / 2.
    for (const [first, last, expected] of [
      [5, 5, [[2.5, 5], [5, 5]]],
      [null, null, [[1.5625, 5.625], [5, 7.5]]],
      [2, 12, [[1, 2.25], [2.5, 4]]],
    ] as const) {
      const wanted = wantedOf([[1, 0, first], [3, 10, last]], { type: "keyed" }, [1.5, 2]);
      for (const [index, [value, rate]] of expected.entries()) {
        const found = wanted[index]!;
        const detail: string = JSON.stringify({ first, last, index, found, value, rate });
        assert.ok(Math.abs(found[0]! - value) < 1e-12 && Math.abs(found[1]! - rate) < 1e-12, detail);
      }
    }
  });

  test("is exactly what a key states at its own second, and no rate where it states none", (): void => {
    const keys = [[1, 0.1, null], [2, 0.7, 0.3], [3, -0.2, null]] as const;
    const wanted = wantedOf(keys, { type: "keyed" }, [1, 2, 3]);
    assert.ok(keys.every(([, value, rate], index) => Object.is(wanted[index]![0], value) && Object.is(wanted[index]![1], rate)), JSON.stringify(wanted));
  });

  test("is nothing before its first key and behind its last one, nor between the keys of another pace", (): void => {
    assert.deepEqual(wantedOf(EVEN, { type: "keyed" }, [0.5, 4]), [null, null]);
    assert.deepEqual(wantedOf([[1, 0, null], [3, 10, null]], { type: "eased", peak: 0.5 }, [1, 2, 3]), [[0, null], null, [10, null]]);
  });
});
