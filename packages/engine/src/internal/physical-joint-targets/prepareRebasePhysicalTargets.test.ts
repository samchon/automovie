import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareRebasePhysicalTargets } from "./prepareRebasePhysicalTargets";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const TURN_Z = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };

describe("prepareRebasePhysicalTargets", () => {
  it("carries the articulation rigidly from its root onto a new root pose", () => {
    // The root moves from (1, 0, 0) to (0, 5, 0) and turns a quarter about Z:
    // the tip one unit along +X from it lands one unit along +Y from the new
    // root and inherits the turn.
    const rebased = prepareRebasePhysicalTargets("root")(
      {
        root: { position: { x: 1, y: 0, z: 0 }, rotation: IDENTITY },
        tip: { position: { x: 2, y: 0, z: 0 }, rotation: IDENTITY },
      },
      { position: { x: 0, y: 5, z: 0 }, rotation: TURN_Z },
    );
    for (const [actual, expected] of [
      [rebased.root!.position.x, 0],
      [rebased.root!.position.y, 5],
      [rebased.tip!.position.x, 0],
      [rebased.tip!.position.y, 6],
      [rebased.tip!.position.z, 0],
      [rebased.tip!.rotation.z, Math.SQRT1_2],
      [rebased.tip!.rotation.w, Math.SQRT1_2],
    ] as const)
      assert.ok(Math.abs(actual - expected) <= 1e-15, `${actual} vs ${expected}`);
  });
});
