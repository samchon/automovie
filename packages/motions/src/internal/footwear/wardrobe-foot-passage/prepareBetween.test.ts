import { nclose, qclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IFootPose } from "./IFootPose";
import { prepareBetween } from "./prepareBetween";

test("the ankle and foot turn share one eased transfer in either read order", (): void => {
  const from: IFootPose = {
    point: { x: 1, y: 0, z: 2 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const to: IFootPose = {
    point: { x: 1, y: 1, z: 0 },
    rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
  };
  const read: ReturnType<typeof prepareBetween> = prepareBetween(from, to);
  // The zero-velocity, zero-acceleration quintic has covered 53/512 at
  // one quarter. Symmetry puts its other quarter 53/512 from the end.
  for (const [at, distance] of [[1, 1], [0.25, 53 / 512], [0, 0], [0.75, 459 / 512], [0.25, 53 / 512]] as const) {
    const { point, rotation }: IFootPose = read(at);
    assert.ok(nclose(point.x, 1) && nclose(point.y, distance) && nclose(point.z, 2 - 2 * distance));
    const halfAngle: number = distance * Math.PI / 4;
    assert.ok(qclose(rotation, { x: 0, y: Math.sin(halfAngle), z: 0, w: Math.cos(halfAngle) }));
  }
});
