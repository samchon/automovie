import assert from "node:assert/strict";
import { test } from "vitest";

import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { beginPose } from "./beginPose";
import { stateProblem } from "./stateProblem";
import { warmPose } from "./warmPose";

test("two moving chains can start from a shared load's requested place only when its translation is free", () => {
  const start = atMoment("start");
  const load = onBody("load");
  const place = { x: 0, y: 0.75, z: 1 };
  const goal = goalOnPlace("there", start, load, place);
  const chain = (id: string) => ({ rig: drawChain(id, [{ length: 1.25 }]), fixed: true });
  const hold = (id: string, first: boolean) => {
    const tip = onBody(id, "tip");
    return {
      id: id + "Grasp", type: "relation" as const, meet: "frames" as const,
      during: spanOf(start), a: first ? load : tip, b: first ? tip : load,
      hold: { turnX: { type: "open" as const } },
    };
  };
  for (const shared of [true, false]) {
    const stated = stateBodies({
      bodies: [
        chain("left"), chain("right"),
        { rig: createBlockRig({ id: "load", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 1, sites: [] }) },
      ],
      statements: [hold("left", false), goal, ...(shared ? [hold("right", true)] : [])],
    });
    const props = askPose(stated);
    for (const free of [true, false]) {
      const problem = stateProblem({
        ...props, habits: Int32Array.from(free ? props.costs.keys() : [0, 1]),
      });
      const before = beginPose(problem);
      const after = warmPose(problem, before);
      if (!free || !shared) {
        assert.equal(after, null);
        continue;
      }
      assert.ok(after);
      assert.deepEqual(after.bodies[2]!.root.position, place);
      assert.deepEqual(after.bodies[2]!.root.rotation, before.bodies[2]!.root.rotation);
      assert.deepEqual(after.bodies.slice(0, 2), before.bodies.slice(0, 2));
      assert.deepEqual(before.bodies[2]!.root.position, { x: 0, y: 0, z: 0 });
    }
  }
});
