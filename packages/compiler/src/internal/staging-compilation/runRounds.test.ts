import type { IAutoMovieStagingResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IMovementScore } from "./IMovementScore";
import type { IRound } from "./IRound";
import { runRounds } from "./runRounds";
import { stagingFinding } from "./stagingFinding";

/** What was found so far, by name. */
type Lists = readonly string[];

interface INamed extends IRound<Lists> {
  readonly name: string;
}

/** What a round of the script finds beside what is known. */
interface IScript {
  readonly score: IMovementScore;
  readonly finds?: readonly string[];
  readonly grown?: readonly IRound.Kind[];
  readonly open?: readonly IRound.Kind[];
}

const TIPS: IMovementScore = [{ rank: 300, misses: [4] }];
const COLLIDES: IMovementScore = [{ rank: 200, misses: [2] }];

/** Run the rounds of a script and tell which movement is kept and what each round was asked with. */
function run(script: (round: number, best: string | null, lists: Lists) => IScript | null): {
  readonly kept: string;
  readonly asked: readonly (readonly [best: string | null, lists: Lists])[];
  readonly ended: readonly IRound.IEnded[];
  readonly told: number;
} {
  const asked: (readonly [string | null, Lists])[] = [];
  let told: number = 0;
  const result = runRounds<Lists, INamed>({
    lists: [],
    tell: () => ++told,
    play: (best, lists): IAutoMovieStagingResult<INamed> => {
      const name: string = `${asked.length}`;
      const answer: IScript | null = script(asked.length, best?.name ?? null, lists);
      asked.push([best?.name ?? null, lists]);
      if (answer === null)
        return {
          success: false,
          value: null,
          errors: [stagingFinding({ kind: "uncalculated", segments: [], value: null, expected: "A movement", reason: "None.", fix: "None." })],
        };
      const { score, finds = [], grown = [], open = [] } = answer;
      return { success: true, value: { name, score, lists: [...lists, ...finds], grown, open } };
    },
  });
  assert.ok(result.success && result.value.type === "best");
  return { kept: result.value.round.name, asked, ended: result.value.ended, told };
}

describe("The rounds of one step", (): void => {
  test("a movement without a miss ends them at once", (): void => {
    const { kept, asked } = run(() => ({ score: [], open: ["momentum"] }));
    assert.deepEqual([kept, asked.length], ["0", 1]);
  });

  test("a repair that breaks something stronger is not taken, and the next one knows of both", (): void => {
    const script: readonly IScript[] = [
      { score: TIPS, open: ["momentum"] },
      { score: COLLIDES, finds: ["pair"], grown: ["clearance"], open: ["clearance"] },
      { score: [] },
    ];
    const { kept, asked } = run((round) => script[round]!);
    assert.equal(kept, "2");
    assert.deepEqual(asked, [[null, []], ["0", []], ["0", ["pair"]]]);
  });

  test("the first of two equal movements is kept, and nothing new ends the work", (): void => {
    const { kept, asked, ended } = run(() => ({ score: TIPS, open: ["momentum"] }));
    assert.deepEqual([kept, asked.length, ended], ["0", 2, []]);
  });

  test("a kind that is used up is named while its movement still misses", (): void => {
    const { kept, asked, ended } = run((round) => ({ score: [{ rank: 300, misses: [9 - round] }], open: ["momentum"] }));
    assert.deepEqual([kept, asked.length, ended], ["2", 3, [{ kind: "momentum", rounds: 2 }]]);
  });

  test("they end by their counts whatever is found", (): void => {
    const all: readonly IRound.Kind[] = ["momentum", "clearance", "load"];
    // Each round opens another kind, so that no two share one.
    const { asked, ended } = run((round) => ({
      score: [{ rank: 300, misses: [99 - round] }],
      finds: [`${round}`],
      grown: [all[round % 3]!],
      open: [all[round % 3]!],
    }));
    assert.ok(asked.length <= 6);
    assert.equal(ended.length, 1);
  });

  test("in which order kinds are named changes nothing", (): void => {
    const orders: readonly (readonly IRound.Kind[])[] = [["momentum", "clearance"], ["clearance", "momentum"]];
    const [one, other] = orders.map((open) => run((round) => ({ score: [{ rank: 300, misses: [9 - round] }], open })));
    assert.deepEqual([one!.kept, one!.asked], [other!.kept, other!.asked]);
  });

  test("a later round without a movement is told and leaves the best one", (): void => {
    const { kept, told } = run((round) => (round === 0 ? { score: TIPS, open: ["momentum"] } : null));
    assert.deepEqual([kept, told], ["0", 1]);
  });
});
