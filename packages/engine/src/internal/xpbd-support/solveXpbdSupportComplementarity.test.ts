import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { solveXpbdSupportComplementarity } from "./solveXpbdSupportComplementarity";

describe("solveXpbdSupportComplementarity", () => {
  it("holds the separating unilateral row and solves the approaching row", () => {
    const impulse: number[] | null = solveXpbdSupportComplementarity({
      k: [
        [2, 0],
        [0, 4],
      ],
      u: [3, -4],
      set: { rows: [{ lower: 0 }, { lower: 0 }], patches: [] },
    });
    assert.deepEqual(impulse, [0, 1]);
  });

  it("keeps sliding in the slip direction at the current normal capacity", () => {
    const impulse: number[] | null = solveXpbdSupportComplementarity({
      k: [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
      u: [-2, -3, -4],
      set: {
        rows: [{ lower: 0 }, {}, {}],
        patches: [
          {
            friction: 0.5,
            normal: 0,
            prior: { first: 0, second: 0 },
            normals: [0],
            tangents: [1, 2],
          },
        ],
      },
    });
    assert(impulse !== null);
    assert.equal(impulse[0], 2);
    // The free tangent is (3, 4), of length 5. The normal permits length 1.
    assert(Math.abs(impulse[1]! - 0.6) < 1e-12);
    assert(Math.abs(impulse[2]! - 0.8) < 1e-12);
  });

  it("reports singular row coupling", () => {
    assert.equal(
      solveXpbdSupportComplementarity({
        k: [[0]],
        u: [-1],
        set: { rows: [{ lower: 0 }], patches: [] },
      }),
      null,
    );
  });
});
