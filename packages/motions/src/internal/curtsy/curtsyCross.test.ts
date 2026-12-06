import type { IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { ICross } from "./curtsy-cross/ICross";
import { curtsyCross } from "./curtsyCross";

/**
 * A rear foot 0.25 m long (soles -0.05 to 0.20 m) behind a lead foot whose
 * heel and toe lie at 0.10 and 0.35 m, in an unturned frame at the origin.
 */
describe("curtsyCross", () => {
  const rotation: IAutoMovieQuaternion = { x: 0, y: 0, z: 0.6, w: 0.8 };
  const feet = {
    front: { x: 0.1, y: 0.08, z: 0 },
    rear: { x: -0.1, y: 0.08, z: -0.3 },
  };
  const soles = { front: [0.1, 0.35, 0.2], rear: [-0.05, 0.2] };

  test("measures the rear foot and places the pelvis a quarter of the lead foot from its heel", () => {
    const cross: ICross = curtsyCross({ origin: { x: 0, y: 0, z: 0 }, yaw: 0 }, feet, soles, "left", rotation);
    close(cross.length, 0.25);
    close(cross.transfer.x, 0.1);
    assert.equal(cross.transfer.y, 0);
    close(cross.transfer.z, 0.75 * 0.1 + 0.25 * 0.35);
    close(cross.approach.z, cross.transfer.z - 0.2 * 0.25);
    assert.equal(cross.approach.x, cross.transfer.x);
  });

  test("crosses the rear ankle a tenth of a foot past the lead ankle, behind the lead heel, keeping its rotation", () => {
    const cross: ICross = curtsyCross({ origin: { x: 0, y: 0, z: 0 }, yaw: 0 }, feet, soles, "left", rotation);
    close(cross.crossed.ankle.x, 0.1 + 0.1 * 0.25);
    close(cross.crossed.ankle.y, 0.08);
    close(cross.crossed.ankle.z, -0.3 + 0.1 - 0.2 - 0.15 * 0.25);
    assert.equal(cross.crossed.rotation, rotation);
  });

  test("mirrors the crossing to the right lead's side", () => {
    const right: ICross = curtsyCross({ origin: { x: 0, y: 0, z: 0 }, yaw: 0 }, feet, soles, "right", rotation);
    close(right.crossed.ankle.x, 0.1 - 0.1 * 0.25);
  });

  test("carries the crossed ankle with the frame's origin and yaw", () => {
    const turned: ICross = curtsyCross({ origin: { x: 1, y: 0, z: 2 }, yaw: 90 }, feet, soles, "left", rotation);
    const local: ICross = curtsyCross({ origin: { x: 0, y: 0, z: 0 }, yaw: 0 }, feet, soles, "left", rotation);
    const distance: number = Math.hypot(turned.crossed.ankle.x - 1, turned.crossed.ankle.z - 2);
    close(distance, Math.hypot(local.crossed.ankle.x, local.crossed.ankle.z));
    close(turned.crossed.ankle.y, local.crossed.ankle.y);
  });
});

function close(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} != ${expected}`);
}
