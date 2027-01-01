import type { IAutoMovieStagingResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { stagingFinding } from "../finding-placing/stagingFinding";
import type { IMovementScore } from "./IMovementScore";
import type { IRound } from "./IRound";
import { runRounds } from "./runRounds";
import { scoreMovement } from "./scoreMovement";

interface INamed extends IRound {
  readonly name: string;
}

const TIPS: IMovementScore = [{ rank: 300, misses: [4] }];
const COLLIDES: IMovementScore = [{ rank: 200, misses: [2] }];

/** Kinds that are open with what they miss. */
const openOf = (misses: IMovementScore, ...kinds: readonly IRound.Kind[]): IRound["open"] => kinds.map((kind) => ({ kind, misses }));

/** A movement that has to be repaired for all that it misses. */
const scored = (score: IMovementScore, ...kinds: readonly IRound.Kind[]): IRound => ({ score, open: openOf(score, ...kinds) });

/** Run the rounds of a script and tell which movement is kept and from which one each round began. */
function run(script: (round: number) => IRound | null): {
  readonly kept: string;
  readonly from: readonly (string | null)[];
  readonly ended: readonly Omit<IRound.IEnded, "attempts">[];
  readonly told: number;
} {
  const { kept, from, ended, told } = watch(script);
  return { kept, from, ended, told };
}

/** The same with the attempts that the first open kind names. */
function watch(script: (round: number) => IRound | null) {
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
        // The answer stays behind the name, so what nobody reads of it is not read here either.
        : { success: true, value: Object.create(answer, { name: { value: name } }) };
    },
  });
  assert.ok(result.success && result.value.type === "best");
  const { round, ended } = result.value;
  return {
    kept: round.name, from, told,
    ended: ended.map(({ kind, rounds, termination }) => ({ kind, rounds, termination })),
    attempts: ended[0]?.attempts,
  };
}

describe("The rounds of one step", (): void => {
  test("a renewed A to B to A keeps B and rejects the returning attempt", () => {
    const a = { ...scored(TIPS, "momentum"), isRenewed: true };
    const b = { ...scored([{ rank: 300, misses: [1] }], "momentum"), isRenewed: true };
    const result = watch((index) => [a, b, a][index] ?? assert.fail("unexpected retry"));
    assert.deepEqual(result.from, [null, "0", "1"]);
    assert.equal(result.kept, "1");
    assert.deepEqual(result.attempts, { selected: 2, rejected: 3, renewals: 2, reason: "worse" });
  });

  test("charges the initial, renewed and rejected attempts before playing each", () => {
    const events: string[] = [];
    const first = { ...scored(TIPS, "momentum"), isRenewed: true };
    const better = scored([{ rank: 300, misses: [1] }], "momentum");
    const result = runRounds<IRound>({
      debit: (resource) => events.push(resource),
      tell: () => assert.fail("no finding"),
      play: (best) => {
        events.push("play");
        return { success: true, value: best === null ? first : better };
      },
    });
    assert.ok(result.success && result.value.type === "best");
    assert.equal(result.value.round, better);
    assert.deepEqual(events, ["attempts", "play", "renewals", "attempts", "play", "attempts", "play"]);
    assert.deepEqual(result.value.ended[0]!.attempts, { selected: 2, rejected: 3, renewals: 1, reason: "tie" });
  });

  test("a movement without a miss, and one that no round could mend, end them at once", (): void => {
    for (const round of [{ score: [], open: openOf([], "momentum") }, { score: TIPS, open: [] }]) {
      const { kept, from, ended } = run(() => round);
      assert.deepEqual([kept, from, ended], ["0", [null], []]);
    }
  });

  test("each repair begins at the better movement before it", (): void => {
    const script: readonly IRound[] = [
      { score: COLLIDES, open: openOf(COLLIDES, "clearance") },
      { score: TIPS, open: openOf(TIPS, "momentum") },
      { score: [], open: [] },
    ];
    const { kept, from, ended } = run((round) => script[round]!);
    assert.deepEqual([kept, from, ended], ["2", [null, "0", "1"], []]);
  });

  test("a repair that breaks something stronger is not taken, and what is open is told", (): void => {
    const { kept, from, ended } = run((round) => (round === 0 ? { score: TIPS, open: openOf(TIPS, "momentum") } : { score: COLLIDES, open: openOf(COLLIDES, "clearance") }));
    assert.deepEqual([kept, from.length, ended], ["0", 2, [{ kind: "momentum", rounds: 1, termination: "stalled" }]]);
  });

  test("the first of two equal movements is kept", (): void => {
    const { kept, from } = run(() => ({ score: TIPS, open: openOf(TIPS, "momentum") }));
    assert.deepEqual([kept, from.length], ["0", 2]);
  });

  test("a repair that is no better is named with its reason, and only its score is read", (): void => {
    const best: IMovementScore = [{ rank: 200, misses: [5, 2] }, { rank: 300, misses: [4] }];
    for (const [score, reason] of [
      [best, "tie"],
      // A score that ends at the miss which decides, and the whole one.
      [[{ rank: 200, misses: [6] }], "worse"],
      [[{ rank: 200, misses: [6, 5, 2] }, { rank: 300, misses: [1] }], "worse"],
    ] as const) {
      const { kept, from, attempts } = watch((round) => round === 0
        ? scored(best, "clearance")
        : { score, get open(): never { throw new Error("nobody reads the lists of a rejected repair"); } });
      assert.deepEqual([kept, from.length], ["0", 2]);
      assert.deepEqual(attempts, { selected: 1, renewals: 0, reason, rejected: 2 });
    }
  });

  test("they end by their count while they still get better", (): void => {
    const { kept, from, ended } = run((round) => scored([{ rank: 300, misses: [9 - round] }], "momentum", "clearance"));
    assert.deepEqual([kept, from.length], ["2", 3]);
    assert.deepEqual(ended, [{ kind: "momentum", rounds: 2, termination: "exhausted" }, { kind: "clearance", rounds: 2, termination: "exhausted" }]);
  });

  test("a round that begins in another way takes no repair away", (): void => {
    const { kept, from, ended } = run((round) => ({ ...scored([{ rank: 300, misses: [9 - round] }], "momentum"), isRenewed: round === 0 }));
    assert.deepEqual([kept, from, ended], ["3", [null, "0", "1", "2"], [{ kind: "momentum", rounds: 2, termination: "exhausted" }]]);
  });

  test("a tied or failed final repair stalls even on the last available attempt", () => {
    for (const failed of [false, true]) {
      const result = run((index) => failed && index === 2
        ? null
        : scored([{ rank: 200, misses: [index === 0 ? 5 : 3] }], "clearance"));
      assert.deepEqual(result, {
        kept: "1", from: [null, "0", "1"], told: failed ? 1 : 0,
        ended: [{ kind: "clearance", rounds: 2, termination: "stalled" }],
      });
    }
  });

  test("a later round without a movement is told and leaves the best one", (): void => {
    const { kept, told } = run((round) => (round === 0 ? scored(TIPS, "momentum") : null));
    assert.deepEqual([kept, told], ["0", 1]);
  });

  test("continues to round 2 on small lead improvements or secondary-miss improvements within the same rank", (): void => {
    const secondary: readonly IRound[] = [
      scored([{ rank: 300, misses: [10, 4] }], "momentum"),
      scored([{ rank: 300, misses: [10, 3] }], "momentum"),
      { score: [], open: [] },
    ];
    const r1 = run((round) => secondary[round]!);
    assert.deepEqual([r1.kept, r1.from, r1.ended], ["2", [null, "0", "1"], []]);

    const smallLead: readonly IRound[] = [
      scored([{ rank: 300, misses: [10] }], "momentum"),
      scored([{ rank: 300, misses: [9.99] }], "momentum"),
      { score: [], open: [] },
    ];
    const r2 = run((round) => smallLead[round]!);
    assert.deepEqual([r2.kept, r2.from, r2.ended], ["2", [null, "0", "1"], []]);
  });

  test("the score reads rounded support cells before deciding whether to repair again", (): void => {
    const trial = (...rows: readonly number[][]) => run((index) => {
      const weights = rows[index]!;
      const peak = Math.max(...weights);
      const score = scoreMovement({ statements: [] }, {
        answers: { requirements: [], clearances: [], supports: [{
          untested: [],
          violations: [{
            of: { type: "limit", body: "pad", part: "sole", field: "support", limit: { value: 0, unit: "m" } },
            statement: -1, bodies: Int32Array.of(0), reads: [],
            interval: { start: 0, end: (weights.length - 1) / 60 }, worst: weights.indexOf(peak) / 60,
            remains: { value: peak * 0.001, unit: "m" }, weight: peak,
            cells: { first: 0, weights: Float64Array.from(weights) },
          }],
        }] },
      });
      return scored(score, "momentum");
    });
    assert.deepEqual(trial([10], [9.99]), {
      kept: "0", from: [null, "0"], ended: [{ kind: "momentum", rounds: 1, termination: "stalled" }], told: 0,
    });
    assert.deepEqual(trial([2], [1]), { kept: "1", from: [null, "0"], ended: [], told: 0 });
    assert.deepEqual(trial([10.01], [10], [1]).from, [null, "0", "1"]);
    assert.deepEqual(trial([10, 2], [10, 1], [1, 1]).from, [null, "0", "1"]);
  });

  test("a gain in contact alone keeps the better movement without a third momentum solve", (): void => {
    const tips: IMovementScore = [{ rank: 300, misses: [2, 2] }];
    const history = run((index) => ({
      score: [
        { rank: 100, misses: [...Array<number>(index === 0 ? 12 : 8).fill(3), ...Array<number>(index === 0 ? 10 : 12).fill(2)] },
        ...tips,
        { rank: 1003, misses: [25, 25, 3, 3] },
      ],
      open: openOf(tips, "momentum"),
    }));
    assert.deepEqual(history, { kept: "1", from: [null, "0"], ended: [{ kind: "momentum", rounds: 1, termination: "stalled" }], told: 0 });
  });

  test("a repair that gained nothing of what is open is the last one", (): void => {
    const play = (contacts: readonly number[], tips: readonly number[]): IRound => ({
      score: [{ rank: 100, misses: contacts }, { rank: 300, misses: tips }],
      open: openOf([{ rank: 300, misses: tips }], "momentum"),
    });
    const same: readonly IRound[] = [play([3, 3], [2, 2]), play([3, 2], [2, 2])];
    const { kept, from, ended } = run((round) => same[round]!);
    assert.deepEqual([kept, from, ended], ["1", [null, "0"], [{ kind: "momentum", rounds: 1, termination: "stalled" }]]);
    const nearer: readonly IRound[] = [play([3, 3], [2, 2]), play([3, 3], [2, 1]), { score: [], open: [] }];
    assert.deepEqual(run((round) => nearer[round]!).from, [null, "0", "1"]);
  });
});
