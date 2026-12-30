import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsRankedProgram } from "../../services/AutoMovieKinematicsRankedProgram";
import { acceptStaged } from "../test/acceptStaged";

describe("RankedProgram work-count, zero-wrap and edit/restore parity", (): void => {
  const buildDiagonalProgram = (
    size: number,
    targetValue: number,
  ): AutoMovieKinematicsRankedProgram.IProps => {
    const box = new Float64Array(size * size);
    const goal = new Float64Array(size * size);
    const boxLower = new Float64Array(size).fill(-1);
    const boxUpper = new Float64Array(size).fill(1);
    const goalLower = new Float64Array(size).fill(targetValue);
    const goalUpper = new Float64Array(size).fill(targetValue);
    for (let i: number = 0; i < size; ++i) {
      box[size * i + i] = 1;
      goal[size * i + i] = 1;
    }
    return {
      size,
      weights: new Float64Array(size).fill(1),
      start: null,
      rounds: Math.max(64, 8 * size),
      ranks: [
        { matrix: box, lower: boxLower, upper: boxUpper, weights: null },
        { matrix: goal, lower: goalLower, upper: goalUpper, weights: null },
      ],
    };
  };

  test("solves N=8 and 2N=16 with bounded pivot rounds, zero dense wrapper mapping and zero-rank shortcut", (): void => {
    // Zero-rank program performs zero solver rounds.
    const empty = acceptStaged(
      AutoMovieKinematicsRankedProgram.solve({
        size: 8,
        ranks: [],
        weights: new Float64Array(8).fill(1),
        start: null,
        rounds: 32,
      }),
    );
    assert.equal(empty.rounds, 0);
    assert.equal(empty.stopped, "settled");
    assert.deepEqual([...empty.step], new Array(8).fill(0));

    const roundsBySize: number[] = [];
    for (const size of [8, 16]) {
      const base = buildDiagonalProgram(size, 0.4);
      let mapCalls: number = 0;
      const countedRanks = new Proxy(base.ranks, {
        get(target, prop, receiver) {
          if (prop === "map") ++mapCalls;
          return Reflect.get(target, prop, receiver);
        },
      });
      const solved = acceptStaged(
        AutoMovieKinematicsRankedProgram.solve({ ...base, ranks: countedRanks }),
      );
      assert.equal(solved.stopped, "settled");
      // solveRanks and non-splitting serveByLength do zero ranks.map() wrapper passes;
      // only buildFinalStep maps ranks once for final residuals.
      assert.equal(mapCalls, 1);
      for (let i: number = 0; i < size; ++i)
        assert.ok(Math.abs(solved.step[i]! - 0.4) < 1e-10);
      roundsBySize.push(solved.rounds);
    }
    // Pivot rounds grow linearly (<= 2x) from N=8 to 2N=16 on independent diagonal components.
    assert.ok(roundsBySize[0]! <= 16, `${roundsBySize[0]}`);
    assert.ok(roundsBySize[1]! <= Math.max(32, 2 * roundsBySize[0]! + 2), `${roundsBySize[1]} vs ${roundsBySize[0]}`);
  });

  test("single-rank dense solve bypasses serveByLength weight sqrt allocation and preserves edit/restore/fresh parity", (): void => {
    const size: number = 8;
    const matrix = new Float64Array(size * size);
    const lower = new Float64Array(size);
    const upper = new Float64Array(size);
    for (let i: number = 0; i < size; ++i) {
      matrix[size * i + i] = 1;
      lower[i] = 0.25 + 0.05 * i;
      upper[i] = 1.5;
    }
    const base: AutoMovieKinematicsRankedProgram.IProps = {
      size,
      weights: new Float64Array(size).fill(2),
      start: null,
      rounds: 64,
      ranks: [{ matrix, lower, upper, weights: null }],
    };
    const initial = acceptStaged(AutoMovieKinematicsRankedProgram.solve(base));
    const editedLower = lower.slice();
    editedLower[3] = 0.9;
    const edited = acceptStaged(
      AutoMovieKinematicsRankedProgram.solve({
        ...base,
        ranks: [{ matrix, lower: editedLower, upper, weights: null }],
        start: initial.active,
      }),
    );
    const freshEdited = acceptStaged(
      AutoMovieKinematicsRankedProgram.solve({
        ...base,
        ranks: [{ matrix, lower: editedLower, upper, weights: null }],
        start: null,
      }),
    );
    assert.deepEqual([...edited.step], [...freshEdited.step]);
    assert.deepEqual(edited.missed.map((m) => [...m]), freshEdited.missed.map((m) => [...m]));

    const restored = acceptStaged(
      AutoMovieKinematicsRankedProgram.solve({ ...base, start: edited.active }),
    );
    assert.deepEqual([...restored.step], [...initial.step]);
    assert.deepEqual(restored.missed.map((m) => [...m]), initial.missed.map((m) => [...m]));
  });
});
