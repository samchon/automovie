import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { placeBodyInFrame } from "./placeBodyInFrame";

const CAMERA = { near: 1, far: 100 };

describe("placeBodyInFrame", (): void => {
  /**
   * Scenarios:
   *
   * 1. A body whose vertices are all in the view is inside, its margin the
   *    distance of the outermost vertex from the edge.
   * 2. A body with its feet in the picture and its head cut off is across.
   * 3. Vertices beyond one common side, or all behind the camera, are outside.
   * 4. A body that spans a corner of the view with every vertex outside, but
   *    beyond different sides, is not taken for outside.
   * 5. A body half behind the camera is across.
   */
  test("a body is inside, across an edge or outside by all of its vertices", (): void => {
    const at = (ndcX: number, ndcY: number, depth: number = 10) => ({
      ndcX,
      ndcY,
      depth,
    });
    assert.deepEqual(placeBodyInFrame([at(0, 0), at(0.75, -0.5)], CAMERA), {
      frame: "inside",
      margin: 0.25,
    });
    assert.deepEqual(placeBodyInFrame([at(0, 0), at(0, 1.5)], CAMERA), {
      frame: "across",
      margin: -0.5,
    });
    assert.equal(placeBodyInFrame([at(2, 0), at(3, 5)], CAMERA).frame, "outside");
    assert.deepEqual(placeBodyInFrame([at(0, 0, -5), at(0, 0, -9)], CAMERA), {
      frame: "outside",
      margin: Number.POSITIVE_INFINITY,
    });
    assert.equal(placeBodyInFrame([at(2, 0), at(0, 2)], CAMERA).frame, "across");
    assert.equal(placeBodyInFrame([at(0, 0), at(0, 0, -5)], CAMERA).frame, "across");
  });
});
