import type { IAutoMovieResolvedStatement, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import { keyedAt } from "./keyedAt";

type IKeys = Extract<IAutoMovieStagingStatement, { readonly type: "keys" }>;

/** What a row for the first hinge of an arm wants at some seconds, where each key is a second, a value and its rate. */
const wantedOf = (
  keys: readonly (readonly [second: number, value: number, rate: number | null])[],
  pace: IKeys["pace"],
  seconds: readonly number[],
): readonly (readonly [value: number | null, rate: number | null] | null)[] => {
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
