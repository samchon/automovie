import type { AutoMovieHumanoidBone, IAutoMovieBone, IAutoMovieSkeleton } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { skeletonRestFrames } from "./skeletonRestFrames";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const YAW = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

function bone(name: AutoMovieHumanoidBone, parent: AutoMovieHumanoidBone | null, x: number, y: number, z: number, rotation = IDENTITY): IAutoMovieBone {
  return { bone: name, parent, rest: { translation: { x, y, z }, rotation, scale: { x: 1, y: 1, z: 1 } }, constraint: null };
}

function skeleton(...bones: IAutoMovieBone[]): IAutoMovieSkeleton {
  return { id: "rig", bones };
}

describe("skeletonRestFrames", () => {
  test("composes each bone's rest frame on its parent's, whatever the declaration order", () => {
    // The spine is declared before the hips; the hips turn a quarter about +y, carrying (1, 0, 0) to (0, 0, -1).
    const frames = skeletonRestFrames(skeleton(bone("spine", "hips", 1, 0.5, 0), bone("hips", null, 0, 1, 0, YAW)));
    const spine = frames.get("spine")!;
    assert.ok(Math.abs(spine.translation.x) <= 1e-12);
    assert.ok(Math.abs(spine.translation.y - 1.5) <= 1e-12);
    assert.ok(Math.abs(spine.translation.z + 1) <= 1e-12);
    for (const q of [spine.rotation, frames.get("hips")!.rotation]) {
      assert.ok(Math.abs(q.x) <= 1e-15 && Math.abs(q.y - Math.SQRT1_2) <= 1e-15 && Math.abs(q.z) <= 1e-15 && Math.abs(q.w - Math.SQRT1_2) <= 1e-15);
    }
    assert.deepEqual(frames.get("hips")!.translation, { x: 0, y: 1, z: 0 });
  });

  test("refuses a duplicated bone, a missing parent and a parent cycle", () => {
    assert.throws(
      () => skeletonRestFrames(skeleton(bone("hips", null, 0, 0, 0), bone("hips", null, 0, 0, 0))),
      /bone "hips" is duplicated at bones\[1\]\.bone; first declared at bones\[0\]\.bone/,
    );
    assert.throws(() => skeletonRestFrames(skeleton(bone("spine", "hips", 0, 0, 0))), /bone "hips" was not provided/);
    assert.throws(() => skeletonRestFrames(skeleton(bone("spine", "chest", 0, 0, 0), bone("chest", "spine", 0, 0, 0))), /parent cycle includes "spine"/);
  });
});
