import type { IAutoMovieJointPose, IAutoMovieSequenceShot } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { TEST_BODIES } from "../test/bodies/TEST_BODIES";
import type { IShotReader } from "./IShotReader";
import { continuity } from "./continuity";

const HALF = Math.sin(0.1);

/** A shot in which one performer stands `x` metres aside, turned 0.2 rad when asked. */
function shot(id: string, x: number, turned: boolean, joints: readonly IAutoMovieJointPose[] = [], scene: string = "yard"): IShotReader {
  return {
    binding: { scene: { type: "scene", id: scene, scope: [] } },
    stage: null,
    reader: { read: () => ({ success: true, value: { performers: [{
      id, placement: null, frames: [], motion: { expression: null, pose: { joints } },
      root: {
        position: { x, y: 0, z: 0 },
        rotation: turned ? { x: 0, y: HALF, z: 0, w: Math.cos(0.1) } : { x: 0, y: 0, z: 0, w: 1 },
      },
    }] } }) },
  } as unknown as IShotReader;
}

function demand(component: IAutoMovieSequenceShot.IContinuity["component"], tolerance: number, node: string): IAutoMovieSequenceShot.IContinuity {
  return { node, component, tolerance };
}

test("measures the change of the root of any body and says that the root is what it compared", (): void => {
  for (const { id, slot, limbs } of TEST_BODIES) {
    const before = shot(id, 0, false);
    // The first joint of the last limb is turned by 90 degrees after the cut.
    const raised: IAutoMovieJointPose = { bone: slot(limbs[limbs.length - 1]![0]!), flexion: 90, abduction: null, twist: null };
    const posed = continuity(before, shot(id, 0, false, [raised]), 1, 1, demand("translation", 0, id));
    assert.deepEqual(posed, { compared: "root", change: 0 });

    const moved = continuity(before, shot(id, 0.25, true), 1, 1, demand("translation", 0.25, id));
    assert.deepEqual(moved, { compared: "root", change: 0.25 });
    const turned = continuity(before, shot(id, 0.25, true), 1, 1, demand("rotation", 0.21, id));
    assert.ok(typeof turned !== "string" && Math.abs(turned.change - 0.2) < 1e-12);
  }
});

test("says why a channel does not continue", (): void => {
  const before = shot("ann", 0, false);
  const cases: readonly (readonly [ReturnType<typeof continuity>, RegExp])[] = [
    [continuity(before, shot("ann", 1, false), 1, 1, demand("translation", 0.5, "ann")), /changes by 1 metres, more than 0\.5/u],
    [continuity(before, shot("ann", 0, false), 1, 1, demand("scale", 0, "ann")), /does not measure the scale/u],
    [continuity(before, shot("bob", 0, false), 1, 1, demand("translation", 0, "ann")), /not measured after/u],
    [continuity(before, shot("ann", 0, false, [], "barn"), 1, 1, demand("translation", 0, "ann")), /different scenes/u],
  ];
  for (const [actual, expected] of cases) {
    assert.ok(typeof actual === "string");
    assert.match(actual, expected);
  }
});
