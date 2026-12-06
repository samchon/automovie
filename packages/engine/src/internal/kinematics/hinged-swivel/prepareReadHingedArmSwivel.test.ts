import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IHingedArmSwivelChain } from "./IHingedArmSwivelChain";
import { prepareReadHingedArmSwivel } from "./prepareReadHingedArmSwivel";

// Unit segments hang along -y and the elbow bends about +x (declared unnormalized).
const CHAIN: IHingedArmSwivelChain = {
  midOffset: { x: 0, y: -1, z: 0 },
  midRest: { x: 0, y: 0, z: 0, w: 1 },
  endOffset: { x: 0, y: -1, z: 0 },
  hinge: { x: 2, y: 0, z: 0 },
};
// Bent a quarter turn, the shoulder-to-wrist line runs along (0, -1, -1) / sqrt 2.
const LINE: IAutoMovieVector3 = { x: 0, y: -Math.SQRT1_2, z: -Math.SQRT1_2 };
const ROOT = { worldPosition: { x: 5, y: 0, z: 0 }, worldRotation: { x: 0, y: 0, z: 0, w: 1 } };

function about(axis: IAutoMovieVector3, degrees: number): IAutoMovieQuaternion {
  const half: number = (degrees * Math.PI) / 360;
  return { x: axis.x * Math.sin(half), y: axis.y * Math.sin(half), z: axis.z * Math.sin(half), w: Math.cos(half) };
}

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-9, `received ${actual}, expected ${expected}`);
}

describe("prepareReadHingedArmSwivel", () => {
  const read = prepareReadHingedArmSwivel(CHAIN);
  // The target lies along the bent chain's own line, so no aim is needed.
  const target: IAutoMovieVector3 = { x: 5, y: -2, z: -2 };

  test("reads the upper rotation's turn about the shoulder-to-wrist line", () => {
    near(read(ROOT, target, about(LINE, 30), Math.PI / 2), 30);
    near(read(ROOT, target, about(LINE, -45), Math.PI / 2), -45);
  });

  test("wraps the swivel into (-180, 180]", () => {
    near(read(ROOT, target, about(LINE, 200), Math.PI / 2), -160);
  });

  test("reads the target in the root's frame", () => {
    // Turned a quarter about +y, the root maps its local (0, -2, -2) to world (-2, -2, 0).
    const turned = { worldPosition: ROOT.worldPosition, worldRotation: about({ x: 0, y: 1, z: 0 }, 90) };
    near(read(turned, { x: 3, y: -2, z: 0 }, about(LINE, 30), Math.PI / 2), 30);
  });
});
