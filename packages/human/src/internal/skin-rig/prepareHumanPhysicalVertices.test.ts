import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareHumanPhysicalVertices } from "./prepareHumanPhysicalVertices";

describe("physical skin vertices", (): void => {
  test("omits correspondence when no point is shared", (): void => {
    assert.equal(prepareHumanPhysicalVertices(Int32Array.of(0, 1, 2)), undefined);
  });

  test("numbers shared points on their second visit and reuses each ID", (): void => {
    // Vertex 1 gets a copy before vertex 0. Vertex 3 remains independent.
    assert.deepEqual(
      prepareHumanPhysicalVertices(Int32Array.of(0, 1, 1, 3, 0, 1, 0)),
      {
        sources: [
          { domain: "human.skin.seam", id: 0 },
          { domain: "human.skin.seam", id: 1 },
        ],
        vertices: [1, 0, 0, null, 1, 0, 1],
      },
    );
  });
});
