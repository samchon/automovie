import { assert, describe, it } from "../../../../../test/src/support/unit";
import type { AutoMovieEngineXpbdSupportRows } from "../../physics/AutoMovieEngineXpbdSupportRows";
import { prepareXpbdSupportLevel } from "./prepareXpbdSupportLevel";
import { solveXpbdSupportCascade } from "./solveXpbdSupportCascade";

describe("prepareXpbdSupportLevel", () => {
  it("stores only the binding inequality and clears it for an interior optimum", () => {
    const bound: AutoMovieEngineXpbdSupportRows.WarmPlace = [0, 2, 0, 0];
    const other: AutoMovieEngineXpbdSupportRows.WarmPlace = [0, 1, 0, 0];
    const solve: ReturnType<typeof prepareXpbdSupportLevel> =
      prepareXpbdSupportLevel([
        { place: bound, row: { indices: [0], weights: [1], value: 2 } },
        { place: other, row: { indices: [0], weights: [1], value: 1 } },
      ]);
    const warm: AutoMovieEngineXpbdSupportRows.WarmPlace[] = [other];

    const constrained: number[] | null = solve([1], [0], [], warm);
    assert.deepEqual(constrained, [2]);
    assert.deepEqual(warm, [bound]);
    assert.deepEqual(solve([1], [-3], [], warm), [3]);
    assert.deepEqual(warm, []);
    assert.deepEqual(constrained, [2]);
  });
});

describe("solveXpbdSupportCascade", () => {
  it("preserves the primary impulse when the secondary level prefers another", () => {
    const solution: number[] | null = solveXpbdSupportCascade({
      k: [[1]],
      u: [0],
      columns: [[1]],
      target: [4],
      set: { rows: [], patches: [] },
      actuators: [{ edge: 0, axis: 0, cap: 10, reverse: 10 }],
      motion: [{ weights: [1], value: 1 }],
      warm: { first: [], second: [] },
    });

    assert(solution !== null);
    assert.equal(solution.length, 1);
    assert(Math.abs(solution[0]! - 4) < 1e-6);
  });
});
