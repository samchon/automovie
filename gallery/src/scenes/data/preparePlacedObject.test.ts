import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePlacedObject } from "./preparePlacedObject";
import { SceneBuild } from "./SceneBuild";
import { sceneFrame } from "./sceneFrame";

/** Rounding of two turned positions below 10 m, metres. */
const ROUNDING: number = 1e-12;

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(Math.abs(actual[axis] - expected[axis]) < ROUNDING, `${axis}: ${actual[axis]} for ${expected[axis]}`);
}

test("a tailgate lowers its grip a quarter turn about its horizontal hinge", (): void => {
  const car = preparePlacedObject(SceneBuild.stock("truck", "pickup", 1.5, 0));
  const closed = car.at();
  const hinge: IAutoMovieVector3 = closed("tailgate").position;
  const start: IAutoMovieVector3 = closed("tailgateGrip").position;
  const end: IAutoMovieVector3 = car.at({ tailgate: 90 })("tailgateGrip").position;
  // At a quarter turn the vertical offset becomes rearward.
  near(end, { x: start.x, y: hinge.y + start.z - hinge.z, z: hinge.z - start.y + hinge.y });
});

test("a turned and moved object turns and moves its sites with it, open or shut", (): void => {
  const placed = SceneBuild.stock("truck", "van", 0, 0);
  const plain = preparePlacedObject(placed);
  const turned = preparePlacedObject({ ...placed, x: 2, y: 0.3, z: -5, yaw: 90 });
  const open = { cargoLeftDoor: 45 };
  for (const state of [undefined, open]) {
    const before = plain.at(state)("cargoLeftDoorHandle");
    const after = turned.at(state)("cargoLeftDoorHandle");
    // A quarter turn about +Y carries +Z to +X and +X to -Z.
    const { x, y, z } = before.position;
    near(after.position, { x: 2 + z, y: 0.3 + y, z: -5 - x });
    const out = sceneFrame.rotateVector(before.rotation, { x: 0, y: 1, z: 0 });
    near(sceneFrame.rotateVector(after.rotation, { x: 0, y: 1, z: 0 }), { x: out.z, y: out.y, z: -out.x });
  }
  assert.notDeepEqual(
    plain.at(open)("cargoLeftDoorHandle").position,
    plain.at()("cargoLeftDoorHandle").position,
  );
});

test("a site without a travel and an unknown site are refused by name", (): void => {
  const car = preparePlacedObject(SceneBuild.stock("truck", "van", 0, 0));
  assert.throws(() => car.travel("cargo"), /cargo of truck/);
  assert.throws(() => car.at()("wing"));
});
