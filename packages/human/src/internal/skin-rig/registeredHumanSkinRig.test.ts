import assert from "node:assert/strict";

import { AutoMovieGeometryRigidTransform, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieModelProducts, IAutoMovieRigidTransform } from "@automovie/interface";
import { test } from "vitest";

import { humanHumanoid } from "../model/humanHumanoid";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { createRegisteredHumanSurvey } from "../test/people/createRegisteredHumanSurvey";
import type { IRegisteredHumanSkinRig } from "./IRegisteredHumanSkinRig";
import { collectHumanSkinPivots } from "./collectHumanSkinPivots";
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
          const frame: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.inverse(binding.inverseBind);
          assert.ok(AutoMovieGeometryVector3.distance(frame.position, { x: z, y, z: -x }) < 1e-9, joint);
        }
    assert.ok(carried > 0);
    assert.ok(carriers.has("leftToes") && carriers.has("rightToes"));
    assert.notDeepEqual(rig.jointPositions.get("leftHalluxDistal"), rig.jointPositions.get("leftToes"));
  },
);

test.each([16, 32])("only the toes need paths among %i independent carriers", (count) => {
  const { skeleton } = createRegisteredHumanSurvey(HUMAN_TEST_PEOPLE.unequalWoman);
  const { joints } = humanHumanoid(skeleton);
  const distinct = joints.filter(({ bone, carrier }) => bone === carrier).slice(0, count);
  assert.equal(distinct.length, count);
  const [root, ...others] = distinct;
  const singles = others.map((joint) => ({ ...joint, parent: root!.bone }));
  let reads = 0;
  const chart = (point: { x: number; y: number; z: number }) => {
    ++reads;
    return point;
  };
  const idle = collectHumanSkinPivots([root!, ...singles], chart);
  assert.deepEqual(idle, []);
  const ignored = reads;
  reads = 0;
  const toe = (name: "leftHalluxProximal" | "leftToe2Proximal") =>
    ({ ...joints.find(({ bone }) => bone === name)!, parent: root!.bone });
  const first = toe("leftHalluxProximal");
  const second = toe("leftToe2Proximal");
  const end = { ...joints.find(({ bone }) => bone === "leftHalluxDistal")!, tip: [0.1, 0.02, 0.2] as const };
  const active = collectHumanSkinPivots([root!, first, ...singles, second, end], chart);
  const point = ([x, y, z]: readonly number[]) => ({ x, y, z });
  assert.deepEqual(active, [
    { bone: first.bone, carrier: "leftToes", parent: root!.carrier,
      path: [point(first.position), point(end.position), point(end.tip)] },
    { bone: second.bone, carrier: "leftToes", parent: root!.carrier, path: [point(second.position)] },
  ]);
  assert.deepEqual({ ignored, active: reads }, { ignored: 0, active: 4 });
});
