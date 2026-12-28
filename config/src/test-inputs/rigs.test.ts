import assert from "node:assert/strict";
import { test } from "vitest";

import {
  createBarLink, createReachRig, facingInto, meetAt, origin, trialSetting, world,
} from "../../test-inputs.ts";

test("builds a chain and its terminal site with one pass over the stated axes", () => {
  for (const size of [8, 16]) {
    let reads = 0;
    const axes: ("x" | "y")[] = [];
    for (let i = 0; i < size; ++i)
      Object.defineProperty(axes, i, { get() { ++reads; return i % 2 ? "x" : "y"; } });
    const rig = createReachRig("arm", axes, 2, 10);
    assert.equal(reads, size);
    assert.equal(rig.links.length, size + 1);
    assert.equal(rig.joints.length, size);
    for (let i = 0; i < size; ++i) {
      const joint = rig.joints[i]!;
      assert.equal(joint.parent, rig.links[i]!.id);
      assert.equal(joint.child, rig.links[i + 1]!.id);
      assert.equal(joint.frame.position.z, i === 0 ? 0 : 2);
      assert.equal(joint.motion.axes[0]!.direction.x, i % 2);
      assert.equal(joint.motion.axes[0]!.rest, 10);
    }
    assert.equal(rig.sites[0]!.on.id, "h" + (size - 1) + "Link");
    assert.equal(rig.sites[0]!.on.frame.position.z, 2);
    assert.notEqual(rig.joints[0]!.frame.rotation, rig.joints[1]!.frame.rotation);
  }
  assert.notEqual(origin().position, origin().position);
  assert.notEqual(world(), world());
  assert.notEqual(trialSetting().tolerance, trialSetting().tolerance);
});

test("lets each owner supply its rotations and retains the inertia of a uniform trial bar", () => {
  const turns: [string, number][] = [];
  const rotate = (axis: string, angle: number) => {
    turns.push([axis, angle]);
    return { x: 0, y: 0, z: 1, w: 0 };
  };
  const bar = createBarLink(rotate, {
    id: "bar", from: { x: 1, y: 0, z: 0 }, to: { x: 1, y: 0, z: 4 },
    radius: 0.5, material: "steel", mass: 2, centre: 0.25, gyration: 0.5,
  });
  assert.deepEqual(bar.mass?.centre, { x: 1, y: 0, z: 1 });
  assert.deepEqual(bar.mass?.moments, { x: 8, y: 8, z: 0.25 });
  assert.equal(bar.solids[0]!.halfLength, 1.5);
  const site = { type: "body", body: "body" };
  assert.equal(facingInto(rotate, site).from, site);
  const relation = meetAt(rotate, "touch", { from: 1 }, world(), site, { lead: 2 });
  assert.equal(relation.b.from, site);
  assert.equal(relation.lead, 2);
  assert.deepEqual(turns, [["x", 90], ["z", 180], ["z", 180]]);
});
