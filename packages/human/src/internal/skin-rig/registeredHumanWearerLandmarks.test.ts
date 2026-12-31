import assert from "node:assert/strict";

import { AutoMovieGeometryRigidTransform, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieModelProducts, IAutoMovieRigidTransform } from "@automovie/interface";
import { test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { createRegisteredHumanSurvey } from "../test/people/createRegisteredHumanSurvey";
import type { IRegisteredHumanSkinRig } from "./IRegisteredHumanSkinRig";
import { registeredHumanSkinRig } from "./registeredHumanSkinRig";
import { registeredHumanWearerLandmarks } from "./registeredHumanWearerLandmarks";

test.each(["child", "unequalWoman", "largeMan"] as const)(
  "neutral garment landmarks retain measured pivots and the carrier order on %s",
  (name): void => {
    const { skeleton, bind, identity }: IAutoMovieModelProducts.ISkinPreparation =
      createRegisteredHumanSurvey(HUMAN_TEST_PEOPLE[name]);
    assert.ok(bind);
    const rig: IRegisteredHumanSkinRig = registeredHumanSkinRig(skeleton, bind, identity);
    const { joints, frames } = registeredHumanWearerLandmarks(rig);
    const carriers: string[] = rig.skeleton.bones.map(({ bone }) => bone);
    const names: Set<string> = new Set(carriers);
    for (const { stations } of bind)
      for (const { joints: measured, position: { x, y, z } } of stations)
        for (const joint of measured) {
          names.add(joint);
          assert.deepEqual(joints[joint], { x: z, y, z: -x }, joint);
          // Inverting two rigid transforms in metres leaves binary64 roundoff.
          assert.ok(AutoMovieGeometryVector3.distance(frames[joint]!.position, joints[joint]!) < 1e-9, joint);
        }
    assert.deepEqual(Object.keys(joints).slice(0, carriers.length), carriers);
    assert.deepEqual(new Set(Object.keys(joints)), names);
    assert.deepEqual(Object.keys(frames), Object.keys(joints));
    assert.ok(names.size > carriers.length);
    for (const [key, binding] of rig.bindings) {
      const frame: IAutoMovieRigidTransform = frames[key]!;
      assert.deepEqual(frame, AutoMovieGeometryRigidTransform.inverse(binding.inverseBind), key);
      if (binding.pivot !== key) {
        assert.deepEqual(joints[key], joints[binding.pivot], key);
        assert.equal(frame, frames[binding.pivot], key);
      }
    }
    assert.notDeepEqual(joints.leftToes, joints.leftHalluxDistal);
    const saved: ReturnType<typeof registeredHumanWearerLandmarks> = structuredClone({ joints, frames });
    assert.throws(() => registeredHumanSkinRig(skeleton, [], identity), /No registered bind station/u);
    const replay: ReturnType<typeof registeredHumanWearerLandmarks> =
      registeredHumanWearerLandmarks(registeredHumanSkinRig(skeleton, [...bind].reverse(), identity));
    assert.deepEqual(replay, saved);
    assert.notEqual(replay.frames.atlas, frames.atlas);
    assert.deepEqual({ joints, frames }, saved);
  },
);
