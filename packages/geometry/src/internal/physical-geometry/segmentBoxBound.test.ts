import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePhysicalShapeBounds } from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import { segmentBoxBound } from "./segmentBoxBound";

const UNIT: IAutoMoviePhysicalShapeBounds.IResult = {
  min: { x: 0, y: 0, z: 0 },
  max: { x: 1, y: 1, z: 1 },
};

describe("segmentBoxBound", () => {
  test("is the boxes' distance less the slack when they are apart", () => {
    // The segment's box spans x 4..5, y 5..9, z 0..1: gaps 3 and 4, so 5.
    assert.equal(
      segmentBoxBound(UNIT, { x: 4, y: 5, z: 0 }, { x: 5, y: 9, z: 1 }),
      5 - weldDistance(5 + 9),
    );
  });

  test("reads the segment's box whatever the order of its ends", () => {
    assert.equal(
      segmentBoxBound(UNIT, { x: 5, y: 9, z: 1 }, { x: 4, y: 5, z: 0 }),
      5 - weldDistance(5 + 9),
    );
  });

  test("is negative infinity where the boxes meet, touching included", () => {
    assert.equal(
      segmentBoxBound(UNIT, { x: -1, y: 0.5, z: 0.5 }, { x: 2, y: 0.5, z: 0.5 }),
      -Infinity,
    );
    assert.equal(
      segmentBoxBound(UNIT, { x: 1, y: 2, z: 0 }, { x: 1, y: 1, z: 0 }),
      -Infinity,
    );
  });

  test("lies below the true distance from a segment beside the box", () => {
    // A diagonal segment whose box clears the unit box by 2 on x: the
    // segment's own nearest point lies at least 2 away.
    const bound: number = segmentBoxBound(
      UNIT,
      { x: 3, y: -4, z: 0.5 },
      { x: 7, y: 6, z: 0.5 },
    );
    assert.equal(bound, 2 - weldDistance(2 + 7));
    assert.ok(bound < 2);
  });

  test("stays below the distance at any size and place", () => {
    for (const size of [1e-4, 1, 1e4]) for (const away of [0, 1e4]) {
      const at = (x: number, y: number, z: number) => ({ x: away + size * x, y: away + size * y, z: away + size * z });
      const bound: number = segmentBoxBound({ min: at(0, 0, 0), max: at(1, 1, 1) }, at(3, 0, 0), at(3, 1, 0));
      assert.ok(bound < 2 * size && bound > 1.99 * size, size + " at " + away);
    }
  });
});
