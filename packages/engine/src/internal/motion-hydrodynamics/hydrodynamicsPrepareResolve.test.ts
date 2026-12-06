import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { STANDARD_GRAVITY } from "../physical-gravity/STANDARD_GRAVITY";
import { hydrodynamicsPrepareResolve } from "./hydrodynamicsPrepareResolve";

describe("hydrodynamicsPrepareResolve", () => {
  const volume: number = (4 / 3) * Math.PI * 0.125;
  const radius: number = 0.5;
  const still = { x: 0, y: 0, z: 0 };

  test("lifts a fully submerged sphere by ρVg and drags it by −½ρ·0.47·πr²·|v|v", () => {
    const resolve = hydrodynamicsPrepareResolve({ volume, surface: 0 });
    const force = resolve({ centre: { x: 0, y: -2, z: 0 }, velocity: { x: 3, y: 0, z: -4 } });
    assert.equal(force.submerged, volume);
    assert.ok(nclose(force.buoyancy.y, 1000 * volume * STANDARD_GRAVITY, 1e-9));
    const drag: number = -0.5 * 1000 * 0.47 * Math.PI * radius * radius * 5;
    assert.ok(nclose(force.drag.x, drag * 3, 1e-9) && nclose(force.drag.z, drag * -4, 1e-9));
    assert.equal(force.buoyancy.x, 0);
  });

  test("submerges half the volume at the waterline and none above it", () => {
    const resolve = hydrodynamicsPrepareResolve({ volume, surface: 1, density: 1025, gravity: 9.8 });
    const half = resolve({ centre: { x: 0, y: 1, z: 0 }, velocity: still });
    assert.ok(nclose(half.submerged, volume / 2, 1e-15));
    assert.ok(nclose(half.buoyancy.y, (1025 * volume * 9.8) / 2, 1e-12));
    assert.ok(half.drag.x === 0 && half.drag.y === 0 && half.drag.z === 0);
    const dry = resolve({ centre: { x: 0, y: 1 + 2 * radius, z: 0 }, velocity: { x: 1, y: 0, z: 0 } });
    assert.deepEqual(dry, { submerged: 0, buoyancy: { x: 0, y: 0, z: 0 }, drag: { x: 0, y: 0, z: 0 } });
  });

  test("follows the spherical cap fraction d²(3 − 2d) by depth in diameters", () => {
    const resolve = hydrodynamicsPrepareResolve({ volume, surface: 0 });
    const force = resolve({ centre: { x: 0, y: 0.25, z: 0 }, velocity: still });
    assert.ok(nclose(force.submerged, volume * 0.0625 * 2.5, 1e-14));
  });

  test("refuses a non-positive volume or density", () => {
    assert.throws(() => hydrodynamicsPrepareResolve({ volume: 0, surface: 0 }));
    assert.throws(() => hydrodynamicsPrepareResolve({ volume: 1, surface: 0, density: 0 }));
  });
});
