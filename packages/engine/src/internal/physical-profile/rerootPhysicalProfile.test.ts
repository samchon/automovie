import type { IAutoMoviePhysicalJoint, IAutoMoviePhysicalProfile } from "@automovie/interface";

import { PhysicalFixtures } from "../../../../../tooling/test-runner/src/support/engine/PhysicalFixtures";
import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { rerootPhysicalProfile } from "./rerootPhysicalProfile";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

describe("rerootPhysicalProfile", () => {
  it("inverts each joint on the path to the new root and mirrors its range", () => {
    const profile = chain();
    const [first, second, side] = profile.joints;
    const rerooted = rerootPhysicalProfile(profile, "tip");
    const [a, b, c] = rerooted.joints;
    assert.equal(c, side);
    for (const [inverted, original] of [[a!, first!], [b!, second!]] as const) {
      assert.equal(inverted.parent, original.child);
      assert.equal(inverted.child, original.parent);
      assert.equal(inverted.parentFrame, original.childFrame);
      assert.equal(inverted.childFrame, original.parentFrame);
      assert.deepEqual([inverted.axes[0]!.minimum, inverted.axes[0]!.maximum], [-0.5, 1]);
    }
    assert.equal(rerooted.segments, profile.segments);
  });

  it("refuses an unknown segment", () => {
    assert.throws(() => rerootPhysicalProfile(chain(), "missing"), /Unknown physical reroot segment missing/);
  });
});

function chain(): IAutoMoviePhysicalProfile {
  const profile = PhysicalFixtures.sphere();
  const [root] = profile.segments;
  profile.segments.push(...["carrier", "tip", "side"].map((bone) => ({ ...structuredClone(root!), bone })));
  profile.joints = [joint("root", "carrier", 1), joint("carrier", "tip", 2), joint("root", "side", 3)];
  return profile;
}

function joint(parent: string, child: string, x: number): IAutoMoviePhysicalJoint {
  return {
    id: child,
    parent,
    child,
    parentFrame: { position: { x, y: 0, z: 0 }, rotation: IDENTITY },
    childFrame: { position: { x: -x, y: 0, z: 0 }, rotation: IDENTITY },
    axes: [{ axis: "z", minimum: -1, maximum: 0.5, stiffness: 0, damping: 0, maximumTorque: 1, channel: child }],
  };
}
