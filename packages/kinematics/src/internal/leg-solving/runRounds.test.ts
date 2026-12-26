import type { IAutoMovieStagingResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { stagingFinding } from "../finding-placing/stagingFinding";
import type { IMovementScore } from "./IMovementScore";
import type { IRound } from "./IRound";
import { runRounds } from "./runRounds";

interface INamed extends IRound {
  readonly name: string;
}

const TIPS: IMovementScore = [{ rank: 300, misses: [4] }];
const COLLIDES: IMovementScore = [{ rank: 200, misses: [2] }];

/** Run the rounds of a script and tell which movement is kept and from which one each round began. */
function run(script: (round: number) => IRound | null): {
  readonly kept: string;
  readonly from: readonly (string | null)[];
  readonly ended: readonly IRound.IEnded[];
  readonly told: number;
} {
  const from: (string | null)[] = [];
  let told: number = 0;
  const result = runRounds<INamed>({
    tell: () => ++told,
    play: (best): IAutoMovieStagingResult<INamed> => {
      const name: string = `${from.length}`;
      const answer: IRound | null = script(from.length);
      from.push(best?.name ?? null);
      return answer === null
        ? {
            success: false,
            value: null,
            errors: [stagingFinding({ kind: "uncalculated", segments: [], value: null, expected: "A movement", reason: "None.", fix: "None." })],
          }
        : { success: true, value: { name, ...answer } };
    },
  });
  assert.ok(result.success && result.value.type === "best");
  return { kept: result.value.round.name, from, ended: result.value.ended, told };
}

describe("The rounds of one step", (): void => {
  test("a movement without a miss, and one that no round could mend, end them at once", (): void => {
    for (const round of [{ score: [], open: ["momentum"] }, { score: TIPS, open: [] }] as const) {
      const { kept, from, ended } = run(() => round);
      assert.deepEqual([kept, from, ended], ["0", [null], []]);
    }
  });

  test("each repair begins at the better movement before it", (): void => {
    const script: readonly IRound[] = [
      { score: COLLIDES, open: ["clearance"] },
      { score: TIPS, open: ["momentum"] },
      { score: [], open: [] },
    ];
    const { kept, from, ended } = run((round) => script[round]!);
    assert.deepEqual([kept, from, ended], ["2", [null, "0", "1"], []]);
  });

  test("a repair that breaks something stronger is not taken, and what is open is told", (): void => {
    const { kept, from, ended } = run((round) => (round === 0 ? { score: TIPS, open: ["momentum"] } : { score: COLLIDES, open: ["clearance"] }));
    assert.deepEqual([kept, from.length, ended], ["0", 2, [{ kind: "momentum", rounds: 1 }]]);
  });

  test("the first of two equal movements is kept", (): void => {
    const { kept, from } = run(() => ({ score: TIPS, open: ["momentum"] }));
    assert.deepEqual([kept, from.length], ["0", 2]);
  });

  test("they end by their count while they still get better", (): void => {
    const { kept, from, ended } = run((round) => ({ score: [{ rank: 300, misses: [9 - round] }], open: ["momentum", "clearance"] }));
    assert.deepEqual([kept, from.length], ["2", 3]);
    assert.deepEqual(ended, [{ kind: "momentum", rounds: 2 }, { kind: "clearance", rounds: 2 }]);
  });

  test("a round that begins in another way takes no repair away", (): void => {
    const { kept, from, ended } = run((round) => ({ score: [{ rank: 300, misses: [9 - round] }], open: ["momentum"], isRenewed: round === 0 }));
    assert.deepEqual([kept, from, ended], ["3", [null, "0", "1", "2"], [{ kind: "momentum", rounds: 2 }]]);
  });

  test("a later round without a movement is told and leaves the best one", (): void => {
    const { kept, told } = run((round) => (round === 0 ? { score: TIPS, open: ["momentum"] } : null));
    assert.deepEqual([kept, told], ["0", 1]);
  });

  test("continues to round 2 on small lead improvements or secondary-miss improvements within the same rank", (): void => {
    const secondary: readonly IRound[] = [
      { score: [{ rank: 300, misses: [10, 4] }], open: ["momentum"] },
      { score: [{ rank: 300, misses: [10, 3] }], open: ["momentum"] },
      { score: [], open: [] },
    ];
    const r1 = run((round) => secondary[round]!);
    assert.deepEqual([r1.kept, r1.from, r1.ended], ["2", [null, "0", "1"], []]);

    const smallLead: readonly IRound[] = [
      { score: [{ rank: 300, misses: [10] }], open: ["momentum"] },
      { score: [{ rank: 300, misses: [9.99] }], open: ["momentum"] },
      { score: [], open: [] },
    ];
    const r2 = run((round) => smallLead[round]!);
    assert.deepEqual([r2.kept, r2.from, r2.ended], ["2", [null, "0", "1"], []]);
  });
});
