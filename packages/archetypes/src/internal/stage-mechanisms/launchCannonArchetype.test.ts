import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createCannonArchetype } from "./createCannonArchetype";
import { launchCannonArchetype } from "./launchCannonArchetype";

const INCH: number = 0.0254;
const FOOT: number = 0.3048;

test("launches the 6-pdr's 3.58 in shot from the muzzle along the bore at 1439 ft/s", (): void => {
  const gun = createCannonArchetype({ kind: "fieldGun" }, 3);
  const launch = launchCannonArchetype(gun);
  assert.ok(Math.abs(launch.speed - 1439 * FOOT) <= 1e-9);
  assert.ok(Math.abs(launch.calibre - 3.58 * INCH) <= 1e-12);
  assert.deepEqual(launch.origin, gun.affordance("muzzle").frame.translation);
  const { x, y, z } = launch.direction;
  assert.ok(Math.abs(Math.hypot(x, y, z) - 1) <= 1e-12);
});

test("aims along the bore of the posed gun and leaves the gun at rest", (): void => {
  const gun = createCannonArchetype({ kind: "fieldGun" }, 3);
  const level = launchCannonArchetype(gun).direction;
  const raised = launchCannonArchetype(gun, { elevation: 5 }).direction;
  // Five degrees of elevation turns the bore by five degrees.
  const cosine: number = level.x * raised.x + level.y * raised.y + level.z * raised.z;
  assert.ok(Math.abs(Math.acos(Math.min(1, cosine)) - (5 * Math.PI) / 180) <= 1e-9);
  assert.deepEqual(launchCannonArchetype(gun).direction, level);
});

test("refuses a gun that publishes no muzzle velocity", (): void => {
  assert.throws(() => launchCannonArchetype(createCannonArchetype({ kind: "mortar" })), {
    name: "AutoMovieArchetypeRefusal",
    archetype: "cannon",
    axis: "kind",
    feasible: { kind: "alternatives", values: ["fieldGun", "navalGun"] },
  });
});
