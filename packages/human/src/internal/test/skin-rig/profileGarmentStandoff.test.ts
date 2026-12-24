import type { IAutoMovieGarmentWearer } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { profileGarmentStandoff } from "./profileGarmentStandoff";

test("separate an obstructed normal from a missed panel and a distant panel", () => {
  const sheet = (z: number) => [0, 0, z, 1, 0, z, 0, 1, z];
  const read = (gap: number, depth?: number, lower = 0, count = 1) => {
    const offset = 3 * count;
    const wearer: IAutoMovieGarmentWearer = {
      positions: [
        ...Array.from({ length: count }, () => sheet(0)).flat(), ...sheet(gap),
        ...(count > 1 ? sheet(gap) : []),
      ],
      indices: [
        ...Array.from({ length: offset }, (_, i) => i),
        offset, offset + 2, offset + 1, ...(count > 1 ? [offset + 3, offset + 5, offset + 4] : []),
      ],
      accepts: (i) => i < offset,
      joints: {
        leftUpperLeg: { x: 1, y: 0, z: 0 }, rightUpperLeg: { x: -1, y: 0, z: 0 },
        leftUpperArm: { x: 1, y: 1, z: 0 }, rightUpperArm: { x: -1, y: 1, z: 0 },
      },
    };
    const layers = depth === undefined ? [] : [{ name: "panel", indices: [0, 1, 2], positions: sheet(depth) }];
    return JSON.parse(profileGarmentStandoff(wearer, layers, {
      standoff: { minimum: 0.0005, maximum: 0.005 },
      regions: [{ name: "front", by: ["panel"], parts: [{
        bounds: [{
          type: "beyond", from: ["leftUpperLeg", "rightUpperLeg"],
          to: ["leftUpperArm", "rightUpperArm"], share: lower,
        }],
      }] }],
    }, 0.002));
  };
  assert.deepEqual(read(0.0035).witness, [0, 1]);
  // Two obstructions still block each failed ray just once, even when
  // enough probes coincide to span several hierarchy leaves.
  const blocked = read(0.0035, undefined, 0, 30);
  assert.equal(blocked.blocked, 30);
  assert.deepEqual(blocked.witness, [0, 30]);
  assert.equal(read(0.02).blocked, 0);
  assert.equal(read(0.02).missed, 1);
  assert.equal(read(0.02, 0.008).far, 1);
  assert.equal(read(0.02, 0.004).within, 1);
  // Only the upper quarter of the height is required. The original
  // centroid lies outside, but the clipped triangle still needs cloth.
  const clipped = read(0.02, undefined, 0.75);
  assert.equal(clipped.missed, 1);
  assert.ok(Math.abs(clipped.low - 5 / 6) < Number.EPSILON);
});
