import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { pairHumanFissureSides } from "./pairHumanFissureSides";
import { pairHumanSides } from "./pairHumanSides";

describe("pairHumanFissureSides", (): void => {
  test("pairs coincident upper and lower closed-fissure sheets uniquely while preserving exact vertex-ID fan reflection", (): void => {
    // Closed lip slit at y = 0 with coincident upper (sheet +1) and lower (sheet -1) vertices
    // at z = -0.02, 0, +0.02. Upper triangles rise to y = +0.01; lower triangles drop to y = -0.01.
    // Vertex layout:
    //   0: upper rim left   (0, 0, -0.02)   3: upper inner left  (0, +0.01, -0.02)
    //   1: upper rim mid    (0, 0,  0.00)   4: upper inner mid   (0, +0.01,  0.00)
    //   2: upper rim right  (0, 0, +0.02)   5: upper inner right (0, +0.01, +0.02)
    //   6: lower rim left   (0, 0, -0.02)   9: lower inner left  (0, -0.01, -0.02)
    //   7: lower rim mid    (0, 0,  0.00)  10: lower inner mid   (0, -0.01,  0.00)
    //   8: lower rim right  (0, 0, +0.02)  11: lower inner right (0, -0.01, +0.02)
    const positions: number[] = [
      0, 0, -0.02, 0, 0, 0, 0, 0, 0.02,
      0, 0.01, -0.02, 0, 0.01, 0, 0, 0.01, 0.02,
      0, 0, -0.02, 0, 0, 0, 0, 0, 0.02,
      0, -0.01, -0.02, 0, -0.01, 0, 0, -0.01, 0.02,
    ];
    // Mirror-symmetric triangulation across z = 0 (outward +X normals on both lips).
    const indices: number[] = [
      // Upper left & reflected upper right
      0, 3, 4, 0, 4, 1,
      2, 4, 5, 2, 1, 4,
      // Lower left & reflected lower right
      6, 10, 9, 6, 7, 10,
      8, 11, 10, 8, 10, 7,
    ];
    const partners: Int32Array = pairHumanSides(positions, indices);
    // `pairHumanSides` leaves all 6 coincident rim vertices unpaired.
    assert.deepEqual([...partners], [-1, -1, -1, 5, 4, 3, -1, -1, -1, 11, 10, 9]);

    const added: number = pairHumanFissureSides(positions, indices, partners);
    assert.equal(added, 6);
    assert.deepEqual([...partners], [2, 1, 0, 5, 4, 3, 8, 7, 6, 11, 10, 9]);
  });

  test("leaves orphan duplicates and asymmetric fissure fans unpaired", (): void => {
    const positions: number[] = [
      0, 0, -0.02, 0, 0, 0, 0, 0, 0.02,
      0, 0.01, -0.02, 0, 0.01, 0, 0, 0.01, 0.02,
      0, 0, -0.02, 0, 0, 0, 0, 0, 0.02,
      0, -0.01, -0.02, 0, -0.01, 0, 0, -0.01, 0.02,
      // Vertex 12: orphan duplicate of vertex 0 with zero incident triangles.
      0, 0, -0.02,
    ];
    // Asymmetric lower right diagonal (`8, 11, 7` instead of `8, 11, 10, 8, 10, 7`).
    const indices: number[] = [
      0, 3, 4, 0, 4, 1,
      2, 4, 5, 2, 1, 4,
      6, 10, 9, 6, 7, 10,
      8, 11, 7, 11, 10, 7,
    ];
    const partners: Int32Array = pairHumanSides(positions, indices);
    const added: number = pairHumanFissureSides(positions, indices, partners);
    // Upper slit still pairs cleanly (`0<->2`, `1<->1`), orphan vertex 12 stays `-1`,
    // and asymmetric lower slit vertices (`6, 7, 8`) stay `-1`.
    assert.equal(added, 3);
    assert.equal(partners[0], 2);
    assert.equal(partners[1], 1);
    assert.equal(partners[2], 0);
    assert.equal(partners[6], -1);
    assert.equal(partners[7], -1);
    assert.equal(partners[8], -1);
    assert.equal(partners[12], -1);
  });
});
