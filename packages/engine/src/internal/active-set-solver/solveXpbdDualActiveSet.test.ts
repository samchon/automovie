import type { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";
import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { solveXpbdDualActiveSet } from "./solveXpbdDualActiveSet";

describe("solveXpbdDualActiveSet", () => {
  const objective: AutoMovieEnginePhysics.ISolveXpbdDualActiveSetProblem = {
    diagonal: [2, 3, 5, 7],
    linear: [1, -2, -12, -21],
    equalities: [
      { indices: [2, 0, 2], weights: [2, 1, -1], value: 4 },
      { indices: [0, 2], weights: [2, 2], value: 8 },
    ],
    inequalities: [
      { indices: [1], weights: [1], value: 2 },
      { indices: [3], weights: [1], value: 4 },
      { indices: [0], weights: [1], value: 0.5 },
      { indices: [1, 3], weights: [1, 1], value: 5 },
    ],
    prefer: [],
  };

  it("accepts redundant sparse equalities and honours warm active-row order", () => {
    // At (1, 2, 3, 4), the gradient (3, 4, 3, 7) is a positive combination of the active normals.
    for (const [prefer, active] of [[[], [0, 1]], [[2, 1, 1], [1, 0]]] as const) {
      const result = solveXpbdDualActiveSet({ ...objective, prefer });
      assert.ok(result);
      assert.deepEqual(result.active, active);
      assert.equal(result.primal.length, 4);
      result.primal.forEach((value, i) => close(value, i + 1));
    }
  });

  it("releases a preferred row when the tighter bound makes it slack", () => {
    // min |x|²/2 subject to x0 + x1 >= 4 has (2, 2), where x0 >= 1 is slack.
    const result = solveXpbdDualActiveSet({
      diagonal: [1, 1],
      linear: [0, 0],
      equalities: [],
      inequalities: [
        { indices: [0], weights: [1], value: 1 },
        { indices: [0, 1], weights: [1, 1], value: 4 },
      ],
      prefer: [0],
    });
    assert.ok(result);
    assert.deepEqual(result.active, [1]);
    close(result.primal[0]!, 2);
    close(result.primal[1]!, 2);
  });

  it("refuses incompatible equalities and incompatible inequalities", () => {
    assert.equal(
      solveXpbdDualActiveSet({
        ...objective,
        equalities: [objective.equalities[0]!, { ...objective.equalities[1]!, value: 9 }],
      }),
      null,
    );
    assert.equal(
      solveXpbdDualActiveSet({
        diagonal: [1],
        linear: [0],
        equalities: [],
        inequalities: [
          { indices: [0], weights: [1], value: 2 },
          { indices: [0], weights: [-1], value: -1 },
        ],
        prefer: [0],
      }),
      null,
    );
  });
});

function close(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-10, `${actual} vs ${expected}`);
}
