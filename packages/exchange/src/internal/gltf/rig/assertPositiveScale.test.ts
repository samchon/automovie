import type { IAutoMovieExternalMotionNodeInspection } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPositiveScale } from "./assertPositiveScale";

function node(x: number, y: number, z: number): IAutoMovieExternalMotionNodeInspection {
  return {
    id: "node_3",
    index: 3,
    name: null,
    parent: null,
    transform: {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x, y, z },
    },
  };
}

test("assertPositiveScale admits an uneven scale and refuses a mirror and a flat axis", (): void => {
  assert.doesNotThrow((): void => assertPositiveScale(node(0.01, 2, 3)));
  assert.throws((): void => assertPositiveScale(node(-1, 1, 1)), /node "node_3" has the scale -1, 1, 1/u);
  assert.throws((): void => assertPositiveScale(node(1, 1, 0)), /has the scale 1, 1, 0/u);
});
