import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieHumanoidBone, IAutoMovieHumanoidSurfaceRegions, IAutoMoviePhysicalProfile, IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanoidSurfaceRayTools } from "./IHumanoidSurfaceRayTools";
import { regionRayOrigin } from "./regionRayOrigin";
import { regionSurfaceRay } from "./regionSurfaceRay";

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

test("paired dorsal supports follow the actual breadth on each side of a shallow back", () => {
  const spine = { x: 0, y: 1.4, z: -0.04 };
  for (const [site, x] of [["backLeft", 0.16], ["backRight", -0.14]] as const) {
    const ray = regionSurfaceRay(site, spine, { x: 0.45 * Math.sign(x), y: 0, z: -1 }, (start, direction) => {
      assert.equal(start, spine);
      assert.deepEqual(direction, { x: Math.sign(x), y: 0, z: 0 });
      return { ...spine, x };
    });
    assert.deepEqual(ray.origin, { ...spine, x: x / 2 });
    assert.deepEqual(ray.direction, { x: 0, y: 0, z: -1 });
  }
  const rear = { x: 0, y: 0, z: -1 };
  assert.deepEqual(regionSurfaceRay("upperBack", spine, rear, unused), { origin: spine, direction: rear });
});
