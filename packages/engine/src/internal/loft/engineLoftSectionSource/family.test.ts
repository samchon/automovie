import type { IAutoMovieLoftViewRead } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { family } from "./family";

const inputs: IAutoMovieLoftViewRead.IJets = {
  extents: [[2, 0, 0], [2, 0, 0], [2, 0, 0], [2, 0, 0]],
  shoulders: [[0.4, 0, 0], [0.4, 0, 0], [0.4, 0, 0], [0.4, 0, 0]],
};

describe("family", () => {
  test("admits complete basis rows of twice the order", () => {
    assert.equal(family({ kind: "basis", order: 1, rows: [[1, 2], [0, 0], [0, 0]] }), true);
  });

  test("refuses a basis of no order or a short row", () => {
    assert.equal(family({ kind: "basis", order: 0, rows: [[], [], []] }), false);
    assert.equal(family({ kind: "basis", order: 1, rows: [[1, 2], [0], [0, 0]] }), false);
  });

  test("admits eight native second-order inputs", () => {
    assert.equal(family({ kind: "native", inputs }), true);
  });

  test("refuses native inputs of another count, a closed extent or a boundary shoulder", () => {
    assert.equal(family({ kind: "native", inputs: { ...inputs, extents: inputs.extents.slice(1) } }), false);
    assert.equal(
      family({ kind: "native", inputs: { ...inputs, extents: [[0, 0, 0], ...inputs.extents.slice(1)] } }),
      false,
    );
    assert.equal(
      family({ kind: "native", inputs: { ...inputs, shoulders: [[1, 0, 0], ...inputs.shoulders.slice(1)] } }),
      false,
    );
  });
});
