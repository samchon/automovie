import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ITimed } from "../leg-solving/ITimed";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { momentAt } from "../test/trial/momentAt";
import { neverComes } from "../test/trial/neverComes";
import { timeStaging } from "../test/trial/timeStaging";
import { nameSecond } from "./nameSecond";
import { prepareMomentKey } from "./prepareMomentKey";

const stage = (middle: number, end: number): ITimed =>
  timeStaging({
    ...TRIAL_SETTING, id: "named", end: atMoment("end"), bodies: [],
    statements: [momentAt("begin", 0), momentAt("middle", middle), momentAt("end", end)],
  });

describe("The name of a second", (): void => {
  const [slow, fast]: readonly ITimed[] = [stage(2, 8), stage(1, 3)];

  test("shared and nested shares name each ancestor once across renumbering", () => {
    const key = (depth: number, skip: number, share: number): string => {
      const first = slow!.staging.moments[0]!;
      const moments = Array.from({ length: skip }, () => first);
      moments.push({ ...first, statement: { path: ['a"b', "x/y"], passes: [0] } }, slow!.staging.moments[1]!);
      for (let i = 0; i < depth; ++i)
        moments.push({ ...first, between: { from: moments.length - 2, to: moments.length - 1, share } });
      return prepareMomentKey({ moments, durations: [] })(moments.length - 1);
    };
    for (const n of [32, 64]) {
      const known = key(n, 0, 0.5);
      assert.equal(known, key(n, 3, 0.5));
      assert.notEqual(known, key(n, 0, 0.25));
      assert.ok(known.length < n * 60);
    }
  });

  test("a moment has one name in every tempo", (): void => {
    for (const [one, other] of [[0, 0], [2, 1], [8, 3]] as const) assert.equal(nameSecond(slow!, one), nameSecond(fast!, other));
  });

  test("a second between two moments is named by its share of the time between them", (): void => {
    assert.equal(nameSecond(slow!, 3.5), nameSecond(fast!, 1.5));
    assert.notEqual(nameSecond(slow!, 3.5), nameSecond(slow!, 5));
  });

  test("different seconds of one staging have different names", (): void => {
    assert.equal(new Set([0, 1, 2, 3.5, 5, 8, 9].map((second) => nameSecond(slow!, second))).size, 7);
  });

  test("a play prepares its clock once and gives ties their first declaration", () => {
    const replay: NonNullable<ITimed["replay"]> = { now: { spans: [], targets: [], folds: [] } };
    let visits = 0;
    const timed = { ...slow!, replay, staging: { ...slow!.staging, durations: slow!.staging.durations.map((one) => ({
      ...one, get from() { ++visits; return one.from; },
    })) } };
    for (const second of [8, 2, 0, 2, 1, 3, 4]) assert.equal(nameSecond(timed, second), nameSecond(slow!, second));
    assert.equal(visits, timed.staging.durations.length);
    assert.equal(nameSecond({ ...fast!, replay }, 1), nameSecond(fast!, 1));
    const seconds = timed.schedule.seconds.map(() => 0);
    assert.equal(nameSecond({ ...timed, schedule: { ...timed.schedule, seconds } }, 0), nameSecond(slow!, 0));
  });

  test("only the moments around it are named, and one that never comes names none", (): void => {
    const never = neverComes("never");
    const reads = (count: number): number => {
      const timed: ITimed = timeStaging({
        ...TRIAL_SETTING, id: "many", end: atMoment(`m${count - 1}`), bodies: [never.body],
        statements: [...Array.from({ length: count }, (_, index) => momentAt(`m${index}`, index)), never.event],
      });
      let sides: number = 0;
      const moments = timed.staging.moments.map((one) => ({ ...one, get side() { ++sides; return one.side; } }));
      const name: string = nameSecond({ ...timed, staging: { ...timed.staging, moments } }, 1.5);
      assert.ok(name.includes("m1") && name.includes("m2") && !name.includes("never"), name);
      return sides;
    };
    const few: number = reads(4);
    assert.ok(few > 0);
    assert.equal(reads(32), few);
  });
});
