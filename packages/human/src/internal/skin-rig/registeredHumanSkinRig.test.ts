import assert from "node:assert/strict";

import { AutoMovieGeometryRigidTransform as R, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieModelProducts, IAutoMovieRigidTransform } from "@automovie/interface";
import { test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { createRegisteredHumanSurvey } from "../test/people/createRegisteredHumanSurvey";
import type { IRegisteredHumanSkinRig } from "./IRegisteredHumanSkinRig";
import { registeredHumanSkinRig } from "./registeredHumanSkinRig";

test.each(["child", "unequalWoman", "largeMan"] as const)(
  "the full native frame set survives motion projection and bind order on %s",
  (name): void => {
    const { skeleton, bind, identity } = createRegisteredHumanSurvey(HUMAN_TEST_PEOPLE[name]);
    assert.ok(bind);
    const rig: IRegisteredHumanSkinRig = registeredHumanSkinRig(skeleton, bind, identity);
    const reversed: IRegisteredHumanSkinRig = registeredHumanSkinRig(skeleton, [...bind].reverse(), identity);
    assert.deepEqual(reversed, rig);
    const carriers: Set<string> = new Set(rig.skeleton.bones.map(({ bone }) => bone));
    let carried: number = 0;
    for (const { stations } of bind)
      for (const { joints, position: { x, y, z } } of stations)
        for (const joint of joints) {
          if (!carriers.has(joint)) ++carried;
          const binding: IAutoMovieModelProducts.IBindJoint | undefined = rig.bindings.get(joint);
          assert.ok(binding, joint);
          assert.deepEqual(rig.jointPositions.get(joint), [z, y, -x], joint);
          // Recovering the centre by inverting the frame incurs roundoff
          // in two rigid compositions on metre-scale coordinates.
          const frame: IAutoMovieRigidTransform = R.inverse(binding.inverseBind);
          assert.ok(V.distance(frame.position, { x: z, y, z: -x }) < 1e-9, joint);
        }
    assert.ok(carried > 0);
    assert.ok(carriers.has("leftToes") && carriers.has("rightToes"));
    assert.notDeepEqual(rig.jointPositions.get("leftHalluxDistal"), rig.jointPositions.get("leftToes"));
  },
);
