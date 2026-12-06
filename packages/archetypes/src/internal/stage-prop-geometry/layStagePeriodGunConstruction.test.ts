import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { layStagePeriodGunConstruction } from "./layStagePeriodGunConstruction";

const PROFILE = { name: "test gun", record: "hand profile", overall: 1.2, barrel: 0.8, depth: 0.14, width: 0.06, radius: 0.012, pull: 0.36, mass: 4 };

const GUN = layStagePeriodGunConstruction<never>(PROFILE, "gun").build(PROFILE.mass);

test("records the profile's overall and barrel lengths and mass", (): void => {
  assert.deepEqual(GUN.dimensions, { length: 1.2, barrel: 0.8, mass: 4 });
});

test("runs the barrel from the breech to the muzzle, which faces down the bore", (): void => {
  const barrel = GUN.parts.find((part): boolean => part.id === "barrel");
  if (barrel?.geometry.type !== "primitive" || barrel.geometry.shape.type !== "cylinder" || barrel.transform === null) assert.fail("barrel");
  assert.ok(Math.abs(barrel.geometry.shape.height - 0.8) <= 1e-15);
  assert.ok(Math.abs(barrel.transform.translation.z - 0.8) <= 1e-15);
  const muzzle = GUN.affordance("muzzle");
  assert.deepEqual(muzzle.frame.translation, { x: 0, y: 0, z: 1.2 });
  assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(muzzle.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: 1 }, 1e-12));
});

test("puts the trigger's face at the pull and the grip between the wrist and the breech", (): void => {
  assert.ok(Math.abs(GUN.affordance("trigger").frame.translation.z - (0.36 - 0.003)) <= 1e-15);
  assert.ok(Math.abs(GUN.affordance("grip").frame.translation.z - (0.36 - 0.12 + 0.4) / 2) <= 1e-15);
  assert.ok(Math.abs(GUN.affordance("foreEnd").frame.translation.z - (0.4 + 0.32)) <= 1e-15);
});

test("hangs the swivels under the fore-stock's front and the butt's toe", (): void => {
  assert.ok(vclose(GUN.affordance("slingFront").frame.translation, { x: 0, y: -0.04, z: 1.05 }, 1e-15));
  assert.ok(vclose(GUN.affordance("slingRear").frame.translation, { x: 0, y: -0.12, z: 0.12 }, 1e-15));
});
