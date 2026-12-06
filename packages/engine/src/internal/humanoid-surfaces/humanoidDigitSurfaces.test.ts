import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanoidDigitSurfaces } from "./humanoidDigitSurfaces";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

function segment(bone: string): IAutoMoviePhysicalSegment {
  return {
    bone,
    neutral: { position: ORIGIN, rotation: IDENTITY },
    mass: 0.01,
    centerOfMass: ORIGIN,
    inertia: { x: 1e-6, y: 1e-6, z: 1e-6 },
    inertiaRotation: IDENTITY,
    shapes: [],
  };
}

// Only the left index has its own distal collider; the other digits fall back to the hand.
const PROFILE: IAutoMoviePhysicalProfile = {
  id: "hand",
  mass: 70,
  centerOfMass: ORIGIN,
  segments: [segment("leftIndexDistal")],
  joints: [],
  materials: [],
  provenance: "fixture",
};

// Every distal joint sits at (1, 0, 0) and every joint before it at the origin, so each digit points along +x.
// A ray leaves the surface 0.02 along its direction.
function rays(hits: [AutoMovieHumanoidBone, IAutoMovieVector3, IAutoMovieVector3][]) {
  return {
    at: (bone: AutoMovieHumanoidBone): IAutoMovieResolvedBone => ({
      bone,
      localRotation: IDENTITY,
      worldPosition: bone.endsWith("Distal") ? { x: 1, y: 0, z: 0 } : ORIGIN,
      worldRotation: IDENTITY,
    }),
    surface: (bone: AutoMovieHumanoidBone, origin: IAutoMovieVector3, direction: IAutoMovieVector3) => {
      hits.push([bone, origin, direction]);
      const size: number = Math.hypot(direction.x, direction.y, direction.z);
      const normal: IAutoMovieVector3 = { x: direction.x / size, y: direction.y / size, z: direction.z / size };
      return { point: { x: origin.x + 0.02 * normal.x, y: origin.y + 0.02 * normal.y, z: origin.z + 0.02 * normal.z }, normal };
    },
    local: (bone: AutoMovieHumanoidBone, world: IAutoMovieVector3, direction: IAutoMovieVector3): IAutoMovieHumanoidSurfaces.IFrame => ({
      bone,
      point: world,
      normal: direction,
    }),
  };
}

describe("humanoidDigitSurfaces", () => {
  test("places a tip and a pad for every digit of both hands in the distal bone's frame", () => {
    const out = humanoidDigitSurfaces(rays([]), PROFILE);
    assert.equal(Object.keys(out).length, 20);
    assert.deepEqual(out.indexTipLeft, { bone: "leftIndexDistal", point: { x: 1.02, y: 0, z: 0 }, normal: { x: 1, y: 0, z: 0 } });
    // The pad leaves palmward (down) from halfway along the tip's reach.
    const pad = out.littlePadRight!;
    assert.equal(pad.bone, "rightLittleDistal");
    assert.ok(Math.abs(pad.point.x - 1.01) <= 1e-12 && Math.abs(pad.point.y + 0.02) <= 1e-12);
    assert.deepEqual(pad.normal, { x: 0, y: -1, z: 0 });
  });

  test("rays a digit through its distal collider when the profile has one and through the hand otherwise", () => {
    const hits: [AutoMovieHumanoidBone, IAutoMovieVector3, IAutoMovieVector3][] = [];
    humanoidDigitSurfaces(rays(hits), PROFILE);
    const bones = new Set(hits.map(([bone]) => bone));
    assert.deepEqual([...bones].sort(), ["leftHand", "leftIndexDistal", "rightHand"]);
    // The tip ray of the thumb leaves its distal joint along the proximal-to-distal line.
    assert.deepEqual(hits[0], ["leftHand", { x: 1, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }]);
  });
});
