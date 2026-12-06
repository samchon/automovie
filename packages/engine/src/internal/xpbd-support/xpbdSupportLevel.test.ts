import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdSupportRows } from "../../physics/AutoMovieEngineXpbdSupportRows";
import { prepareXpbdSupportLevel } from "./prepareXpbdSupportLevel";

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
