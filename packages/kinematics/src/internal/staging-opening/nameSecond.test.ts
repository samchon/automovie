import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ITimed } from "../leg-solving/ITimed";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { momentAt } from "../test/trial/momentAt";
import { neverComes } from "../test/trial/neverComes";
import { timeStaging } from "../test/trial/timeStaging";
import { nameSecond } from "./nameSecond";
import { prepareSecondNamer } from "./prepareSecondNamer";

const stage = (middle: number, end: number): ITimed =>
  timeStaging({
    ...TRIAL_SETTING, id: "named", end: atMoment("end"), bodies: [],
    statements: [momentAt("begin", 0), momentAt("middle", middle), momentAt("end", end)],
  });

describe("The name of a second", (): void => {
  const [slow, fast]: readonly ITimed[] = [stage(2, 8), stage(1, 3)];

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

  test("Rank #8: prepareSecondNamer builds momentKeys once for 64 queries (32 targets + 32 plan groups) with bit-identical names and tie order", (): void => {
    // 32 moments including exact ties (m4/m5 at 1.0, m10/m11 at 2.5) and spread timestamps.
    const statements = Array.from({ length: 32 }, (_, i) => {
      const t: number =
        i === 5 ? 1.0 : i === 11 ? 2.5 : i * 0.25;
      return momentAt(`m${i}`, t);
    });
    // An event that never comes has no second, so it names none.
    const never = neverComes("never");
    const base: ITimed = timeStaging({
      ...TRIAL_SETTING,
      id: "many-moments",
      end: atMoment("m31"),
      bodies: [never.body],
      statements: [...statements, never.event],
    });
    const { schedule } = base;

    let momentKeyBuilds: number = 0;
    const instrumentedStaging = {
      ...base.staging,
      get durations() {
        ++momentKeyBuilds;
        return base.staging.durations;
      },
    };
    const timed = { staging: instrumentedStaging, schedule };

    const namer = prepareSecondNamer(timed);
    assert.equal(
      momentKeyBuilds,
      1,
      "prepareSecondNamer must construct momentKeys exactly once",
    );

    // 32 target seconds (exact hits, ties, before-start, after-end) + 32 plan-group interior seconds.
    const queries: readonly number[] = [
      ...Array.from({ length: 32 }, (_, i) =>
        i === 0 ? -0.5 : i === 31 ? 12.0 : i * 0.25,
      ),
      ...Array.from({ length: 32 }, (_, i) => i * 0.25 + 0.073),
    ];
    assert.equal(queries.length, 64);

    const preparedNames: readonly string[] = queries.map((q) => namer(q));
    assert.equal(
      momentKeyBuilds,
      1,
      "64 prepared queries must trigger 0 additional momentKeys constructions",
    );

    assert.ok(preparedNames.every((name) => !name.includes("never")));

    const referenceTimed = { staging: base.staging, schedule };
    for (let i: number = 0; i < queries.length; ++i) {
      const q: number = queries[i]!;
      assert.equal(
        preparedNames[i],
        nameSecond(referenceTimed, q),
        `query ${i} (${q} s) must match uncached nameSecond bit-for-bit`,
      );
    }
  });
});
