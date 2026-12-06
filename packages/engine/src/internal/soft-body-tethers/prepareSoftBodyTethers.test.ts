import { softPanel } from "../../../../../tooling/test-runner/src/support/engine/softPanel";
import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSoftBodyTethers } from "./prepareSoftBodyTethers";

// A 3 x 3 sheet of half-metre cells held at its top corners, particles 0 and 2.
const SHEET = softPanel({ columns: 3, rows: 3, spacing: { u: 0.5, v: 0.5 } });
const HELD: Float64Array = Float64Array.of(0, 1, 0, 1, 1, 1, 1, 1, 1);
/** A cell diagonal and the straight distance two rows down and one column across, as the solver measures them. */
const DIAGONAL: number = Math.sqrt(0.5);
const KNIGHT: number = Math.sqrt(1.25);

describe("prepareSoftBodyTethers", () => {
  it("roots each free particle at its geodesically nearest held particle, the lower index on a tie", () => {
    const { root, length } = prepareSoftBodyTethers(SHEET, { distance: "geodesic", stretch: 1 })(HELD);
    // Particles 1, 4 and 7 lie as far from 0 as from 2 and keep root 0, which is popped first.
    assert.deepEqual([...root], [-1, 0, -1, 0, 0, 2, 0, 0, 2]);
    // Paths walk structural and shear edges: 7 is one diagonal and one row down.
    assert.deepEqual([...length], [0, 0.5, 0, 0.5, DIAGONAL, 0.5, 1, 0.5 + DIAGONAL, 1]);
  });

  it("measures a euclidean tether straight to the same root and scales both kinds by the stretch", () => {
    const euclidean = prepareSoftBodyTethers(SHEET, { distance: "euclidean", stretch: 1.25 })(HELD);
    assert.deepEqual([...euclidean.root], [-1, 0, -1, 0, 0, 2, 0, 0, 2]);
    // Particle 7 sits half a metre across and a metre down from particle 0.
    assert.deepEqual(
      [...euclidean.length],
      [0, 0.5, 0, 0.5, DIAGONAL, 0.5, 1, KNIGHT, 1].map((value) => 1.25 * value),
    );
  });

  it("follows the held set of each read and tethers nothing when nothing is held", () => {
    const read = prepareSoftBodyTethers(SHEET, { distance: "geodesic", stretch: 1 });
    const lone = read(Float64Array.of(1, 1, 1, 1, 0, 1, 1, 1, 1));
    // The centre holds alone: its four row and column neighbours sit half a metre away, the corners one diagonal.
    assert.deepEqual([...lone.root], [4, 4, 4, 4, -1, 4, 4, 4, 4]);
    assert.deepEqual([...lone.length], [DIAGONAL, 0.5, DIAGONAL, 0.5, 0, 0.5, DIAGONAL, 0.5, DIAGONAL]);
    assert.deepEqual([...read(new Float64Array(9).fill(1)).root], new Array(9).fill(-1));
  });
});
