import { AutoMovieGeometryTransform as Transform } from "@automovie/geometry";
import type { IAutoMoviePose, IAutoMovieSeededChainFit } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareArmSwivel } from "./prepareArmSwivel";

test("two alternating placements share their swivel search and return private poses", () => {
  const pose: IAutoMoviePose = { skeleton: "rig", root: Transform.identity(),
    joints: [{ bone: "rightLowerArm", flexion: 30, abduction: 0, twist: null }] };
  const aim = { x: 1, y: 2, z: 3 };
  const bend = { x: 0, y: 1, z: 0 };
  const rotation = { ...bend, y: 0, w: 1 };
  const read = prepareArmSwivel();
  let searches = 0;
  function solve(): IAutoMovieSeededChainFit {
    ++searches;
    return { pose: structuredClone(pose), seed: null };
  }
  for (let i = 0; i < 100; ++i) {
    const answer = read(pose, { ...aim, x: i % 2 }, bend, rotation, solve);
    assert.deepEqual(answer.pose, pose);
    answer.admit();
    answer.pose.joints[0]!.flexion = -1;
  }
  assert.equal(searches, 2);
  read(pose, aim, { ...bend, x: -0 }, rotation, solve);
  read(pose, aim, bend, { ...rotation, y: -0 }, solve);
  pose.joints[0]!.twist = 0;
  read(pose, aim, bend, rotation, solve);
  pose.joints[0]!.twist = null;
  pose.root!.translation.x = 1;
  read(pose, aim, bend, rotation, solve);
  assert.equal(searches, 6);
  pose.root!.translation.x = 0;
  read(pose, aim, bend, rotation, solve);
  assert.equal(searches, 6);
  prepareArmSwivel()(pose, aim, bend, rotation, solve);
  assert.equal(searches, 7);
});
