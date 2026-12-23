import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { orientFamily } from "./orientFamily";
import type { IAutoMovieFamily } from "../../../geometry/construction/IAutoMovieFamily";

// Three controls per axis: x then z.
const basis: IAutoMovieFamily = {
  kind: "basis",
  order: 3,
  rows: [
    [1, 2, 3, 4, 5, 6],
    [7, 8, 9, 10, 11, 12],
    [13, 14, 15, 16, 17, 18],
  ],
};

describe("orientFamily", () => {
  test("copies a forward family", () => {
    const out: IAutoMovieFamily = orientFamily(basis, 1);
    assert.deepEqual(out, basis);
    assert.notEqual(out, basis);
  });

  test("mirrors basis controls across the u axis and flips the station slope", () => {
    // Control q takes control (n - q) mod n; z changes sign; the first station
    // derivative row changes sign once more.
    assert.deepEqual(orientFamily(basis, -1), {
      kind: "basis",
      order: 3,
      rows: [
        [1, 3, 2, -4, -6, -5],
        [-7, -9, -8, 10, 12, 11],
        [13, 15, 14, -16, -18, -17],
      ],
    });
  });

  test("is an involution on basis families", () => {
    assert.deepEqual(orientFamily(orientFamily(basis, -1), -1), basis);
  });

  test("reflects native inputs by the boundary's quarter order", () => {
    const out: IAutoMovieFamily = orientFamily(
      {
        kind: "native",
        inputs: {
          extents: [[1, 0.1, 0], [2, 0.2, 0], [3, 0.3, 0], [4, 0.4, 0]],
          shoulders: [[0.1, 0, 0], [0.2, 0, 0], [0.3, 0, 0], [0.4, 0, 0]],
        },
      },
      -1,
    );
    assert.deepEqual(out, {
      kind: "native",
      inputs: {
        extents: [[1, -0.1, 0], [4, -0.4, 0], [3, -0.3, 0], [2, -0.2, 0]],
        shoulders: [[0.4, -0, 0], [0.3, -0, 0], [0.2, -0, 0], [0.1, -0, 0]],
      },
    });
  });
});
