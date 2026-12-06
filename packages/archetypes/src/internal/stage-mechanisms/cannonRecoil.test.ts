import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { cannonRecoil } from "./cannonRecoil";
import { createCannonArchetype } from "./createCannonArchetype";

const POUND: number = 0.45359237;
const FOOT: number = 0.3048;

test("starts a field gun's run back at the shot's momentum over the gun's mass", (): void => {
  // The 6-pdr's 6.1 lb shot at 1439 ft/s (1861 Ordnance Manual).
  const gun = createCannonArchetype({ kind: "fieldGun" }, 7);
  const track = cannonRecoil(gun, 2);
  assert.equal(track.link, "recoil");
  assert.ok(track.profile.type === "braked");
  assert.equal(track.profile.start, 2);
  assert.equal(track.profile.from, 0);
  assert.ok(Math.abs(track.profile.rate * (gun.dimensions.mass ?? Number.NaN) - 6.1 * POUND * 1439 * FOOT) <= 1e-9);
  // Gibbon's run of 1.5 to 2 yd.
  assert.ok(track.profile.to >= 1.5 * 3 * FOOT && track.profile.to <= 2 * 3 * FOOT);
});

test("refuses a gun without a recoil slider", (): void => {
  assert.throws(() => cannonRecoil(createCannonArchetype({ kind: "mortar" }), 0), {
    name: "AutoMovieArchetypeRefusal",
    kind: "parameter",
    archetype: "cannon",
    axis: "kind",
    feasible: { kind: "alternatives", values: ["fieldGun"] },
  });
});
