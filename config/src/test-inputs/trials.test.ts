import assert from "node:assert/strict";
import { test } from "vitest";

import {
  addOver, baseOf, createBlockRig, goalOnPlace, goalOnValue, momentAt,
  offsetFrom, onBody, placeBody, placeGround, placeStand, spanOf,
} from "../../test-inputs.ts";

test("keeps the trial's stated times, optional fields and bounds", () => {
  const first = momentAt("open", 1);
  assert.deepEqual(first, { type: "instant", id: "open", at: { type: "second", second: 1 } });
  const span = spanOf(first.at);
  assert.equal(span.to, null);
  const end = momentAt("close", 4);
  const during = spanOf(first.at, end.at);
  assert.equal(during.to, end.at);
  const law = { type: "linear" };
  const motion = addOver("arc", "arm", "elbow", during, law);
  assert.equal(motion.law, law);
  assert.deepEqual(motion.on, [{
    type: "coordinate", coordinate: { body: "arm", of: "elbow", axis: "turn" }, factor: 1,
  }]);
  assert.equal(motion.ramp, 0);
  const keys = [{ at: first.at }];
  assert.deepEqual(baseOf("rest", "arm", span, keys).pace, { type: "keyed" });
  const pace = { type: "even" };
  assert.equal(baseOf("rest", "arm", span, keys, { pace }).pace, pace);
  const target = goalOnValue({
    id: "bend", at: end.at, body: "arm", of: "elbow", axis: "turn", value: 40, spread: 2,
  });
  assert.deepEqual(target.aim.within, { least: 38, most: 42 });
  const arm = onBody("arm");
  assert.deepEqual(arm, { type: "body", body: "arm" });
  const position = { x: 1, y: 2, z: -1 };
  const palm = offsetFrom(onBody("arm", "palm"), position);
  assert.deepEqual(palm.by.rotation, { x: 0, y: 0, z: 0, w: 1 });
  assert.ok(!Object.hasOwn(goalOnPlace("grip", end.at, palm, position), "rank"));
  const aim = goalOnPlace("grip", end.at, palm, position, 0);
  assert.equal(aim.rank, 0);
  assert.deepEqual(aim.aim.hold.z, { type: "held", value: -1 });
  assert.deepEqual(aim.aim.hold.turnY, { type: "open" });
});

test("separates movable blocks from fixed supports and centres the contact patch", () => {
  const floor = placeGround();
  assert.equal(floor.start.place.position.y, -0.5);
  assert.equal(floor.rig.sites[0]!.on.frame.position.y, 0.5);
  assert.equal(floor.rig.links[0]!.mass, null);
  const top = { x: 2, y: 1.5, z: -3 };
  const stand = placeStand("stand", top, { x: 0.5, z: 1 });
  assert.equal(stand.fixed, true);
  assert.deepEqual(stand.start.place.position, { x: 2, y: 0.75, z: -3 });
  const site = stand.rig.sites[0]!;
  assert.equal(site.on.frame.position.y, 0.75);
  assert.deepEqual(site.surface, {
    type: "patch",
    outline: [{ x: -0.5, z: -1 }, { x: 0.5, z: -1 }, { x: 0.5, z: 1 }, { x: -0.5, z: 1 }],
  });
  for (const size of [8, 16]) {
    let reads = 0;
    const half = {
      get x() { ++reads; return 1; },
      get y() { ++reads; return 2; },
      get z() { ++reads; return 3; },
    };
    for (let i = 0; i < size; ++i) {
      const rig = createBlockRig({ id: "block", half, mass: 3, sites: [] });
      assert.deepEqual(rig.links[0]!.mass?.moments, { x: 13, y: 10, z: 5 });
      const armFrame = onBody("arm", "palm");
      const body = placeBody("box", rig);
      assert.ok(!Object.hasOwn(body, "fixed"));
      assert.equal(body.rig, rig);
      const values = [{ id: "turn", value: 2 }];
      const placed = placeBody("other", rig, { in: armFrame, values });
      assert.equal(placed.start.in, armFrame);
      assert.equal(placed.start.values, values);
      assert.notEqual(body.start.place, floor.start.place);
      createBlockRig({ id: "fixed", half, mass: null, sites: [] });
    }
    assert.equal(reads, size * 3);
  }
});
