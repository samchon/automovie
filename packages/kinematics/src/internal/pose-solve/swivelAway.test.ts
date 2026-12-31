import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { swivelAway } from "./swivelAway";

const ROOT: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const END: IAutoMovieVector3 = { x: 2, y: 0, z: 0 };
const BEND: IAutoMovieVector3 = { x: 1, y: 1, z: 0 };

describe("swivelAway", () => {
  test("takes the bend to the far side of the line from the place", () => {
    // From a place at -z the bend at +y turns a quarter to +z.
    const angle = swivelAway(ROOT, BEND, END, { x: 1, y: 0, z: -1 })!;
    assert.ok(Math.abs(angle - Math.PI / 2) < 1e-12);
    const turned = AutoMovieGeometryQuaternion.rotateVector(
      AutoMovieGeometryQuaternion.fromAxisAngleVector({ x: angle, y: 0, z: 0 }),
      BEND,
    );
    assert.ok(AutoMovieGeometryVector3.distance(turned, { x: 1, y: 0, z: 1 }) < 1e-12);
  });

  test("turns a bend that faces the place by a half and leaves one that already faces away", () => {
    assert.ok(Math.abs(Math.abs(swivelAway(ROOT, BEND, END, BEND)!) - Math.PI) < 1e-12);
    assert.ok(Math.abs(swivelAway(ROOT, BEND, END, { x: 1, y: -1, z: 0 })!) < 1e-12);
  });

  test("does not read how far the place lies along the line", () => {
    assert.equal(
      swivelAway(ROOT, BEND, END, { x: -5, y: 0, z: -1 }),
      swivelAway(ROOT, BEND, END, { x: 7, y: 0, z: -1 }),
    );
  });

  test("tells no turn where none changes a distance", () => {
    assert.equal(swivelAway(ROOT, BEND, ROOT, END), null);
    assert.equal(swivelAway(ROOT, { x: 1, y: 0, z: 0 }, END, BEND), null);
    assert.equal(swivelAway(ROOT, BEND, END, { x: 3, y: 0, z: 0 }), null);
  });
});
