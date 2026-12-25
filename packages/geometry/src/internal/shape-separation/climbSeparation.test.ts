import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { createRandom } from "../counter-random/createRandom";
import { climbSeparation } from "./climbSeparation";
import { createSeparationWorkspace } from "./createSeparationWorkspace";
import type { ISeparationCore } from "./ISeparationCore";
import type { ISeparationWorkspace } from "./ISeparationWorkspace";
import { prepareSeparationCore } from "./prepareSeparationCore";
import { prepareSeparationRound } from "./prepareSeparationRound";
import { readGapAlong } from "./readGapAlong";

const STILL = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

/** Two cores that share a frame, `b` moved along X and Y. */
function besides(a: ISeparationCore, b: ISeparationCore, x: number, y: number): ISeparationWorkspace {
  const work = createSeparationWorkspace([a, b]);
  work.relative.set([1, 0, 0, 0, 1, 0, 0, 0, 1, x, y, 0]);
  if (b.disc !== null) work.tilt.set(b.disc.axis);
  return work;
}

describe("climbSeparation", () => {
  it("ends only where no direction around has a greater gap, from anywhere", () => {
    const wheel = prepareSeparationRound([{ x: 0, y: -0.2, z: 0 }, { x: 0, y: 0.2, z: 0 }], { x: 0, y: 1, z: 0 }, 0.15, 0);
    const rod = prepareSeparationCore({ id: "rod", material: "wood", transform: STILL, kind: "capsule", halfLength: 0.25, radius: 0.02 });
    const axle = prepareSeparationRound([{ x: -0.1, y: 0, z: 0 }, { x: 0.1, y: 0, z: 0 }], { x: 1, y: 0, z: 0 }, 0.1, 0);
    const random = createRandom("33445566778899aabbcc");
    let drawn = 0;
    const between = (low: number, high: number): number => low + (high - low) * random.float(drawn++);
    for (const other of [rod, axle])
      for (let trial = 0; trial < 60; ++trial) {
        const work = besides(wheel, other, between(-0.1, 0.1), between(-0.1, 0.1));
        const start = [between(-1, 1), between(-1, 1), between(-1, 1)];
        const size = Math.hypot(...start);
        const before = readGapAlong(wheel, other, work, start[0]! / size, start[1]! / size, start[2]! / size);
        for (let k = 0; k < 3; ++k) work.found[k] = start[k]! / size;
        climbSeparation(wheel, other, work);
        const [x, y, z, gap] = work.found as unknown as [number, number, number, number];
        assert.ok(gap >= before);
        assert.ok(Math.abs(gap - readGapAlong(wheel, other, work, x, y, z)) <= 1e-15);
        // A step of 1e-4 radians along each of 24 ways raises nothing beyond the tolerance. The gap
        // has a corner along the axis of a disc, where the climb may stop.
        const near = [wheel.disc!.axis, work.tilt].some((axis) => Math.abs(axis[0]! * x + axis[1]! * y + axis[2]! * z) > 1 - 1e-6);
        if (near) continue;
        const steep = Math.abs(z) > 0.7;
        const flat = steep ? Math.hypot(y, z) : Math.hypot(x, y);
        const [ux, uy, uz] = steep ? [0, z / flat, -y / flat] : [-y / flat, x / flat, 0];
        const [vx, vy, vz] = [y * uz! - z * uy!, z * ux! - x * uz!, x * uy! - y * ux!];
        for (let i = 0; i < 24; ++i) {
          const c = 1e-4 * Math.cos((i * Math.PI) / 12), s = 1e-4 * Math.sin((i * Math.PI) / 12);
          const [nx, ny, nz] = [x + c * ux! + s * vx, y + c * uy! + s * vy, z + c * uz! + s * vz];
          const long = Math.hypot(nx, ny, nz);
          assert.ok(readGapAlong(wheel, other, work, nx / long, ny / long, nz / long) <= gap + Math.max(wheel.tolerance, other.tolerance), `trial ${trial} stops short of a greater gap`);
        }
      }
  });
});
