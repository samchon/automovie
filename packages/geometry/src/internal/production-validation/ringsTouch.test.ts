import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieGeometrySpace } from "../../space";
import { ringsTouch } from "./ringsTouch";

const ring = (points: [number, number][]) => AutoMovieGeometrySpace.footprintRing(points.map(([x, z]) => ({ x, y: 0, z })));
const outer = ring([[0, 0], [4, 0], [4, 4], [0, 4]]);

describe("ringsTouch", (): void => {
  test("a hole strictly inside does not touch", (): void => {
    assert.equal(ringsTouch(ring([[1, 1], [2, 1], [2, 2], [1, 2]]), outer), false);
  });

  test("a hole vertex on the outer boundary touches", (): void => {
    assert.equal(ringsTouch(ring([[0, 1], [2, 1], [2, 2]]), outer), true);
  });

  test("an outer vertex on the hole boundary touches", (): void => {
    // No hole vertex lies on the outer square, but the hole's edge from
    // (−1, −1) to (1, 1) carries the outer corner (0, 0).
    assert.equal(ringsTouch(ring([[-1, -1], [1, 1], [1, -1]]), outer), true);
  });
});
