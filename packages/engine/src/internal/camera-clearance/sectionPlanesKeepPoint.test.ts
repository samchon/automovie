import type { IAutoMovieSectionPlane } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sectionPlanesKeepPoint } from "./sectionPlanesKeepPoint";

describe("sectionPlanesKeepPoint", (): void => {
  const floor: IAutoMovieSectionPlane = {
    point: { x: 0, y: 2, z: 0 },
    normal: { x: 0, y: 1, z: 0 },
  };
  const wall: IAutoMovieSectionPlane = {
    point: { x: 1, y: 0, z: 0 },
    normal: { x: 1, y: 0, z: 0 },
  };

  test("keeps everything without planes", (): void => {
    assert.equal(sectionPlanesKeepPoint([], { x: 9, y: 9, z: 9 }), true);
  });

  test("intersects the kept half-spaces and keeps the plane itself", (): void => {
    assert.deepEqual(
      [
        sectionPlanesKeepPoint([floor, wall], { x: 0, y: 1, z: 0 }),
        sectionPlanesKeepPoint([floor, wall], { x: 1, y: 2, z: 0 }),
        sectionPlanesKeepPoint([floor, wall], { x: 0, y: 3, z: 0 }),
        sectionPlanesKeepPoint([floor, wall], { x: 2, y: 1, z: 0 }),
      ],
      [true, true, false, false],
    );
  });

  test("stops at the first removing plane before a degenerate one", (): void => {
    const degenerate: IAutoMovieSectionPlane = {
      point: { x: 0, y: 0, z: 0 },
      normal: { x: 0, y: 0, z: 0 },
    };
    assert.equal(sectionPlanesKeepPoint([floor, degenerate], { x: 0, y: 3, z: 0 }), false);
    assert.throws((): boolean => sectionPlanesKeepPoint([degenerate], { x: 0, y: 0, z: 0 }), RangeError);
  });
});
