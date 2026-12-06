import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IRingVertex } from "./IRingVertex";
import { ascending } from "./ascending";

describe("ascending", () => {
  test("starts at the least reduced phase and unwraps the rest past it", () => {
    const out: IRingVertex[] = ascending([10, 11, 12], [1, -0.5, 0.2]);
    assert.deepEqual(
      out.map((v: IRingVertex): number => v.index),
      [12, 10, 11],
    );
    assert.equal(out[0]!.phase, 0.2);
    assert.equal(out[1]!.phase, 1);
    // -0.5 reduces into [0, 2π) once.
    assert.equal(out[2]!.phase, -0.5 + 2 * Math.PI);
  });

  test("reduces phases beyond one turn and keeps them increasing", () => {
    // Cyclic order 3, 5, 1 after reduction: the ring starts at its third vertex.
    const out: IRingVertex[] = ascending(
      [0, 1, 2],
      [2 * Math.PI + 3, 2 * Math.PI + 5, 4 * Math.PI + 1],
    );
    assert.deepEqual(
      out.map((v: IRingVertex): number => v.index),
      [2, 0, 1],
    );
    for (let k: number = 1; k < out.length; k++)
      assert.ok(out[k]!.phase > out[k - 1]!.phase);
    assert.ok(out[out.length - 1]!.phase - out[0]!.phase < 2 * Math.PI);
  });
});
