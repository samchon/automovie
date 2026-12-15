import { nclose } from "@automovie/config";
import type { IAutoMovieMotionHumanArmGeometry, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readHumanArmPartnerPlane } from "./readHumanArmPartnerPlane";

const centre: IAutoMovieVector3 = { x: 2, y: 1, z: 0 };
const sphere: IAutoMovieMotionHumanArmGeometry.IShape = {
  bone: "leftUpperArm", part: 5, centre, radius: 0.125,
  pose: { position: centre, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  shape: {
    id: "arm", kind: "sphere", material: "skin", radius: 0.125,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  },
};

test("a crossing chord can pass on one shoulder-facing side in either order", (): void => {
  for (const sign of [-1, 1]) {
    const plane: ReturnType<typeof readHumanArmPartnerPlane> = readHumanArmPartnerPlane(
      sphere, { x: 3, y: 2, z: 0 },
      { start: { x: 2 - sign, y: 1, z: 0 }, to: { x: 2 + sign, y: 1, z: 0 } },
    );
    assert.ok(plane);
    assert.ok(nclose(plane.normal.x, 0, 0));
    assert.ok(nclose(plane.normal.y, 1, 0));
    assert.ok(nclose(plane.normal.z, 0, 0));
    assert.ok(nclose(plane.point.y, 1.125, 0));
  }
});

test("a stationary chord needs a shoulder outside the obstacle", (): void => {
  const chord: Parameters<typeof readHumanArmPartnerPlane>[2] = { start: centre, to: centre };
  assert.equal(readHumanArmPartnerPlane(sphere, centre, chord), undefined);
  assert.equal(readHumanArmPartnerPlane(sphere, { ...centre, x: 2.1 }, chord), undefined);
  const plane: ReturnType<typeof readHumanArmPartnerPlane> =
    readHumanArmPartnerPlane(sphere, { ...centre, x: 3 }, chord);
  assert.ok(plane);
  assert.ok(nclose(plane.point.x, 2.125, 0));
});
