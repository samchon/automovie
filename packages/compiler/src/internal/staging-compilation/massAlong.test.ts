import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { massAlong } from "./massAlong";

const centre = { x: 1, y: 2, z: 3 };

describe("What a wish tells of the place of a mass", (): void => {
  test("a wish without a free axis tells the whole place along the axes of the world", (): void => {
    const half = Math.SQRT1_2;
    for (const along of [massAlong(centre), massAlong(centre, { rotation: { x: 0, y: half, z: 0, w: half }, isOpen: [false, false, false] })])
      assert.deepEqual(along.map(({ place }) => place), [1, 2, 3]);
  });

  test("a free axis of a frame that is turned leaves the directions beside it", (): void => {
    const angle: number = (37 * Math.PI) / 180;
    const along = massAlong(centre, { rotation: { x: 0, y: Math.sin(angle / 2), z: 0, w: Math.cos(angle / 2) }, isOpen: [true, false, false] });
    assert.equal(along.length, 2);
    const free = { x: Math.cos(angle), y: 0, z: -Math.sin(angle) };
    for (const { direction, place } of along) {
      assert.ok(Math.abs(AutoMovieGeometryVector3.dot(direction, free)) < 1e-12);
      assert.ok(Math.abs(AutoMovieGeometryVector3.dot(direction, centre) - place) < 1e-12);
    }
  });

  test("a frame whose axes are all free asks nothing", (): void => {
    assert.deepEqual(massAlong(centre, { rotation: { x: 0, y: 0, z: 0, w: 1 }, isOpen: [true, true, true] }), []);
  });
});
