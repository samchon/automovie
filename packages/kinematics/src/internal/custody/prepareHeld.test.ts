import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHeld } from "./prepareHeld";

test("two hands carry the rigid prop level and preserve its center as they spread", (): void => {
  const offset = (x: number): Frame => ({
    position: { x, y: 0, z: 0 },
    rotation: Q.identity(),
  });
  const hand = (x: number, z: number): Frame => ({
    position: { x, y: 1, z },
    rotation: Q.identity(),
  });
  const fit = prepareHeld(offset(0.2), offset(-0.2));
  // Film refinement gates in metres and degrees.
  const grid = (value: number): number => Math.round(value / 0.001) * 0.001 + 0;
  const at = ({ position, rotation }: Frame) => ({
    position: [position.x, position.y, position.z].map(grid),
    level: Math.abs(Q.dot(rotation, Q.identity())) >= Math.cos(0.5 * Math.PI / 360),
  });
  assert.deepEqual(
    {
      held: at(fit(hand(-0.2, 1), hand(0.2, 1))),
      carried: at(fit(hand(-0.2, 2), hand(0.2, 2))),
      spread: at(fit(hand(-0.5, 1), hand(0.5, 1))),
    },
    {
      held: { position: [0, 1, 1], level: true },
      carried: { position: [0, 1, 2], level: true },
      spread: { position: [0, 1, 1], level: true },
    },
  );
});
