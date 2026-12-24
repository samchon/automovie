import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { CHAIN } from "./CHAIN";
import { orient } from "./orient";
import type { IAutoMovieLoftViewRead } from "../../../geometry/loft/IAutoMovieLoftViewRead";

const inputs: IAutoMovieLoftViewRead.IJets = {
  extents: [[1, 0.1, 0.01], [2, 0.2, 0.02], [3, 0.3, 0.03], [4, 0.4, 0.04]],
  shoulders: [[0.1, 0.01, 0.001], [0.2, 0.02, 0.002], [0.3, 0.03, 0.003], [0.4, 0.04, 0.004]],
};

describe("orient", () => {
  test("copies inputs unchanged for a forward station", () => {
    const out: IAutoMovieLoftViewRead.IJets = orient(inputs, 1);
    assert.deepEqual(out, inputs);
    assert.notEqual(out.extents[0], inputs.extents[0]);
  });

  test("mirrors the quarters and negates first derivatives for a reversed station", () => {
    // Reversing the station swaps +v and -v and reverses the cyclic shoulder order.
    assert.deepEqual(orient(inputs, -1), {
      extents: [[1, -0.1, 0.01], [4, -0.4, 0.04], [3, -0.3, 0.03], [2, -0.2, 0.02]],
      shoulders: [[0.4, -0.04, 0.004], [0.3, -0.03, 0.003], [0.2, -0.02, 0.002], [0.1, -0.01, 0.001]],
    });
  });

  test("is an involution", () => {
    assert.deepEqual(orient(orient(inputs, -1), -1), inputs);
  });

  test("refuses chain inputs by name and invalid scalars", () => {
    assert.throws(() => orient({ ...inputs, touch: inputs.extents }, -1), (error: unknown): boolean =>
      error instanceof Error && error.message === CHAIN,
    );
    assert.throws(() => orient({ ...inputs, shoulders: [[1, 0, 0], ...inputs.shoulders.slice(1)] }, 1), /scalar2/);
  });
});
