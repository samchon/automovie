import type { IAutoMoviePhysicalShape, IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareSeparationCore } from "../shape-separation/prepareSeparationCore";
import { environmentFrame } from "./environmentFrame";
import { standingBodies } from "./standingBodies";

function box(x: number, z: number, halfX: number, halfZ: number): IAutoMoviePhysicalShape {
  return { id: "", material: "", kind: "box", transform: environmentFrame({ x, y: 0.5, z }),
    halfExtents: { x: halfX, y: 0.5, z: halfZ } };
}
const at = (x: number, z: number, turn: number = 0): IAutoMovieRigidTransform => environmentFrame({ x, y: 0, z }, turn);

test("a body in the hollow of another one stands clear, and one in an arm of it is as deep as it stands", (): void => {
  // Two arms of 2 by 0.6 m that meet at a right angle, and a stool of 0.4 m.
  const [desk, stool] = standingBodies([
    [box(1, 0.3, 1, 0.3), box(0.3, 1, 0.3, 1)].map(prepareSeparationCore),
    [prepareSeparationCore(box(0, 0, 0.2, 0.2))],
  ]);
  const depth = (x: number, z: number, turn?: number): number => desk!.depth(at(0, 0), stool!, at(x, z, turn));
  assert.equal(depth(1.2, 1.2), 0);
  assert.equal(depth(1.2, 1.2, 45), 0);
  assert.ok(Math.abs(depth(1.2, 0.7) - 0.1) < 1e-12);
  assert.ok(Math.abs(stool!.depth(at(1.2, 0.7), desk!, at(0, 0)) - 0.1) < 1e-12);
  // The corner of the turned stool reaches half its diagonal toward the arm.
  assert.ok(Math.abs(depth(1.2, 0.8, 45) - (0.2 * Math.SQRT2 - 0.2)) < 1e-12);
  assert.equal(depth(50, 0), 0);
});
