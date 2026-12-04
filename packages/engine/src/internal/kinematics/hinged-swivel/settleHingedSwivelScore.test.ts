import { assert, describe, test } from "../../../../../../test/src/support/unit";
import type { IHingedSwivelComparisonScore } from "./IHingedSwivelComparisonScore";
import type { IHingedSwivelDeferredScore } from "./IHingedSwivelDeferredScore";
import { settleHingedSwivelScore } from "./settleHingedSwivelScore";

describe("settleHingedSwivelScore", () => {
  test("captures a legal candidate's two readings once in comparison order", (): void => {
    const calls: string[] = [];
    const score: IHingedSwivelComparisonScore = {
      overshoot: 0,
      deviation: 12,
      positive(): boolean {
        calls.push("legality");
        return false;
      },
      exact(): number {
        calls.push("deviation");
        return 18;
      },
      tiebreak(): number {
        calls.push("second key");
        return -2;
      },
    };

    const settled: IHingedSwivelDeferredScore = settleHingedSwivelScore(score);
    assert.deepEqual(calls, ["legality", "deviation", "second key"]);
    assert.deepEqual([settled.tiebreak!(), settled.exact!(), settled.exact!()], [-2, 18, 18]);
    assert.deepEqual(calls, ["legality", "deviation", "second key"]);
    assert.equal(score.deviation, 12);
  });

  test("leaves the readings deferred when excessive motion makes the candidate illegal", (): void => {
    let reads: number = 0;
    const exact = (): number => ++reads;
    const tiebreak = (): number => ++reads;
    const settled: IHingedSwivelDeferredScore = settleHingedSwivelScore({
      overshoot: 2,
      deviation: 0,
      exact,
      tiebreak,
    });

    assert.equal(reads, 0);
    assert.equal(settled.exact, exact);
    assert.equal(settled.tiebreak, tiebreak);
  });

  test("skips legality when the score has neither deferred reading", (): void => {
    const score: IHingedSwivelComparisonScore = {
      overshoot: 0,
      deviation: 3,
      positive: (): never => assert.fail("legality must stay unread"),
    };

    assert.deepEqual(settleHingedSwivelScore(score), {
      exact: undefined,
      tiebreak: undefined,
    });
  });
});
