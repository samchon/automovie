import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { FOUR_LEGGED_RIG } from "../test/FOUR_LEGGED_RIG";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { sweepRest } from "./sweepRest";

test("one requested end follows the same nonzero rest as the complete tree", () => {
  const rig: IAutoMovieRig = {
    ...FOUR_LEGGED_RIG,
    joints: FOUR_LEGGED_RIG.joints!.map((joint, index) => index !== 0 || joint.motion.type !== "axes"
      ? joint
      : { ...joint, motion: { ...joint.motion, axes: joint.motion.axes.map((axis) => ({ ...axis, rest: 2 })) } }),
  };
  const admitted = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig }));
  const full = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({
    rig: admitted,
    pose: { body: 0, root: TRIAL_ORIGIN, values: Float64Array.from(admitted.coordinates, (one) => one.rest),
      rates: null, velocity: null },
    want: {},
  }));
  const end = "fore-left-lower";
  const selected = sweepRest(rig, new Set([end]));
  assert.ok(selected);
  assert.deepEqual([...selected.keys()], [end]);
  const at = admitted.links.findIndex(({ id }) => id === end) * 7;
  const { position, rotation } = selected.get(end)!;
  assert.deepEqual([position.x, position.y, position.z, rotation.x, rotation.y, rotation.z, rotation.w],
    [...full.frames.subarray(at, at + 7)]);
  assert.equal(sweepRest({ ...rig, links: [] }, new Set([end])), null);
});
