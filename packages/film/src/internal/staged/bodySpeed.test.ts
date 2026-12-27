import type { IAutoMovieResolvedRig, IAutoMovieRigidTransform } from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bodySpeed } from "./bodySpeed";

const UNTURNED: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

/** A thin rod of 2 m and 3 kg along x whose origin is one end. */
function rod(known: boolean): IAutoMovieResolvedRig {
  const rig: ReturnType<typeof AutoMovieKinematicsRigAdmission.admit> = AutoMovieKinematicsRigAdmission.admit({ rig: {
    type: "rig", id: "rod", materials: [],
    links: [{ id: "rod", solids: [], mass: known ? {
      mass: 3, centre: { x: 1, y: 0, z: 0 }, moments: { x: 0, y: 1, z: 1 }, products: { x: 0, y: 0, z: 0 },
    } : null }],
  } });
  assert.ok(rig.success);
  return rig.value;
}

test("a rod that turns about its end has the energy of its mass", (): void => {
  const rig: IAutoMovieResolvedRig = rod(true);
  const links = new Map(rig.rig.links.map((link) => [link.id, link]));
  for (const { rotation } of [UNTURNED, { rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } }]) {
    const speed: number | null = bodySpeed(rig, {
      frames: Float64Array.of(5, 0, 0, rotation.x, rotation.y, rotation.z, rotation.w), velocities: Float64Array.of(0, 0, 0, 0, 90, 0),
    }, links);
    // The square of the speed is the mean of (w x)^2 over the length: w^2 4 / 3.
    assert.ok(Math.abs(speed! - Math.PI / Math.sqrt(3)) < 1e-12);
  }
  const unknown = rod(false);
  const frames = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
  assert.equal(bodySpeed(unknown, { frames, velocities: new Float64Array(6) },
    new Map(unknown.rig.links.map((link) => [link.id, link]))), null);
  assert.equal(bodySpeed(rig, { frames, velocities: null }, links), null);
});
