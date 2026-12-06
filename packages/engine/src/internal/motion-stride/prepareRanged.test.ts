import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareRanged } from "./prepareRanged";

const identity = { x: 0, y: 0, z: 0, w: 1 };

describe("prepareRanged", () => {
  test("moves the mount so the foot stays within range while the carrier advances", () => {
    // The carrier moves +Z at 1 m/s; a foot planted at the middle sweeps back 0.5 m to front 0.5 m.
    const carrier = (t: number) => ({ translation: { x: 0, y: 0, z: t }, rotation: identity, scale: { x: 1, y: 1, z: 1 } });
    const ranged = (deviation: number) => prepareRanged({ carrier, mount: { x: 0, y: 0, z: 0 } } as never, { nominal: { x: 0, y: 0, z: 0.2 }, deviation: { x: 0.1, y: 0, z: deviation } } as never);
    const middle = carrier(0.5);
    const place = (m: { x: number; y: number; z: number }) => ({ x: m.x + middle.translation.x, y: m.y, z: m.z + middle.translation.z });
    const result = ranged(0.6)(0, 1, 0.5, middle, place);
    // Foot local z spans [-0.5, 0.5] at offset 0; the range [-0.4, 0.8] needs +0.1.
    assert.ok(Math.abs(result.mount.z - 0.1) < 1e-12);
    assert.equal(result.mount.x, 0);
    assert.equal(result.contains, undefined);
    // A range 0.8 wide cannot hold the 1 m sweep, so the mount stays put.
    assert.equal(ranged(0.4)(0, 1, 0.5, middle, place).mount.z, 0);
  });
  test("returns an exact site check when a foothold search follows", () => {
    const carrier = () => ({ translation: { x: 0, y: 0, z: 0 }, rotation: identity, scale: { x: 1, y: 1, z: 1 } });
    const ranged = prepareRanged({ carrier, mount: { x: 0, y: 0, z: 0 }, foothold: {} } as never, { nominal: { x: 0, y: 0, z: 0 }, deviation: { x: 0.1, y: 0, z: 0.1 } } as never);
    const result = ranged(0, 0.2, 0.1, carrier(), (m) => ({ ...m }));
    assert.ok(result.contains!({ x: 0.1, y: 5, z: -0.1 }));
    assert.ok(!result.contains!({ x: 0.2, y: 0, z: 0 }));
  });
});
