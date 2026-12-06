import type { IAutoMovieFootPlant, IAutoMovieViolationAppendSink } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IStageGround } from "../scene-staging/IStageGround";
import { checkScopedGaitContacts } from "./checkScopedGaitContacts";
import type { IScopedGaitGround } from "./IScopedGaitGround";

/** Support windows start at 0, 2 and 4 seconds of a 6-second shot. */
const windowStarts: number[] = [0, 2, 4];
const scope = {
  windowStarts,
  indexAt: (t: number): number => (t < 2 ? 0 : t < 4 ? 1 : 2),
} as unknown as IStageGround;
const foot = { foot: "left" };

function check(over: { period?: number; plants?: object[]; ground: object[] }): unknown[] {
  const values: unknown[] = [];
  const out = { push: (_: unknown, __: unknown, ___: unknown, value: unknown): void => void values.push(value) };
  checkScopedGaitContacts({
    scope,
    period: over.period ?? 1,
    duration: 6,
    plants: (over.plants ?? []) as IAutoMovieFootPlant[],
    groundEvidence: over.ground as IScopedGaitGround[],
    out: out as unknown as IAutoMovieViolationAppendSink,
    path: "$a",
  });
  return values;
}

describe("checkScopedGaitContacts", (): void => {
  test("a full cycle whose floor misses its support is reported with its offset", (): void => {
    assert.deepEqual(check({ ground: [{ window: 1, low: 0.1, high: 0.2, foot }] }), [{ foot: "left", rootOffset: { low: 0.1, high: 0.2 } }]);
    assert.equal(check({ ground: [{ window: 2, low: -0.3, high: -0.1, foot }] }).length, 1);
  });

  test("a floor straddling the support meets it", (): void => {
    assert.deepEqual(check({ ground: [{ window: 1, low: -0.1, high: 0.1, foot }] }), []);
  });

  test("a window a plant touches is contacted, through every window it spans", (): void => {
    const ground = [0, 1, 2].map((window) => ({ window, low: 0.1, high: 0.2, foot }));
    assert.deepEqual(check({ plants: [{ start: 1, end: 2 }], ground }).length, 1);
  });

  test("a window shorter than one period, a footless record or no period is skipped", (): void => {
    assert.deepEqual(check({ period: 3, ground: [{ window: 1, low: 0.1, high: 0.2, foot }] }), []);
    assert.deepEqual(check({ ground: [{ window: 1, low: 0.1, high: 0.2 }] }), []);
    assert.deepEqual(check({ period: 0, ground: [{ window: 1, low: 0.1, high: 0.2, foot }] }), []);
  });
});
