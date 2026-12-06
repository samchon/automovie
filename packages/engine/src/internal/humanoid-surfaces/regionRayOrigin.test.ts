import type { AutoMovieHumanoidBone, IAutoMovieHumanoidSurfaceRegions, IAutoMoviePhysicalProfile, IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IHumanoidSurfaceRayTools } from "./IHumanoidSurfaceRayTools";
import { regionRayOrigin } from "./regionRayOrigin";

const PROFILE: IAutoMoviePhysicalProfile = {
  id: "human",
  mass: 70,
  centerOfMass: { x: 0, y: 1, z: 0 },
  segments: [],
  joints: [],
  materials: [],
  provenance: "fixture",
};
const STATION: IAutoMovieHumanoidSurfaceRegions.IOrigin = { type: "station", bone: "head", toward: "centre", share: 0 };
const STATIONED: IAutoMovieVector3 = { x: 9, y: 9, z: 9 };
// The head stands at (0, 1.6, 0), turned 90 degrees about +y: its local +x points to world -z.
const HEAD: IAutoMovieResolvedBone = {
  bone: "head",
  localRotation: { x: 0, y: 0, z: 0, w: 1 },
  worldPosition: { x: 0, y: 1.6, z: 0 },
  worldRotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
};

function unused(): never {
  throw new Error("unused");
}
const RAYS: IHumanoidSurfaceRayTools = {
  at: (bone: AutoMovieHumanoidBone): IAutoMovieResolvedBone => (bone === "head" ? HEAD : unused()),
  bounds: unused,
  local: unused,
  station: (station: IAutoMovieHumanoidSurfaceRegions.IOrigin): IAutoMovieVector3 => (station === STATION ? STATIONED : unused()),
  exit: unused,
  surface: unused,
};

describe("regionRayOrigin", () => {
  test("starts every ray at its station without an ear origin", () => {
    assert.equal(regionRayOrigin(PROFILE, RAYS, "earLeft", STATION), STATIONED);
  });

  test("starts an ear ray at the profile's ear origin carried by the head", () => {
    const origin = regionRayOrigin({ ...PROFILE, earRayOrigin: { x: 0.08, y: 0, z: 0 } }, RAYS, "earRight", STATION);
    assert.ok(Math.abs(origin.x) <= 1e-12);
    assert.ok(Math.abs(origin.y - 1.6) <= 1e-12);
    assert.ok(Math.abs(origin.z + 0.08) <= 1e-12);
  });

  test("starts any other region at its station even with an ear origin", () => {
    assert.equal(regionRayOrigin({ ...PROFILE, earRayOrigin: { x: 0.08, y: 0, z: 0 } }, RAYS, "crown", STATION), STATIONED);
  });
});
