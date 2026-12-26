import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMovement } from "../leg-solving/IMovement";
import { firstWay } from "../leg-solving/firstWay";
import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { leadTargets } from "./leadTargets";

test("both ends of a hold on what stands still ask for one pose", (): void => {
  // The bar of 1 m turns about X, so at 30 degrees its tip is 0.5 m below the hinge.
  const { aim } = goalOnPlace("", atMoment("middle"), onBody("bar", "tip"), { x: 0, y: -0.5, z: 0.8660254037844386 });
  withTimed({
    ...TRIAL_SETTING, id: "holds", end: atMoment("end"),
    bodies: [placeBody("bar", createReachRig("bar", ["x"], 1, 0), {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("middle", 1), momentAt("late", 2), momentAt("end", 3),
      { type: "goal", id: "held", when: spanOf(atMoment("middle"), atMoment("late")), by: [{ body: "bar", of: "h0" }], aim },
    ],
  }, (timed): void => {
    const first: IMovement = acceptStaged(firstWay(timed, { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] }, 0));
    const { targets } = leadTargets(timed, first, 0);
    assert.deepEqual(targets.map(({ second }) => second), [1, 2]);
    assert.deepEqual(targets[1]!.near.bodies, targets[0]!.near.bodies);
    for (const { knot } of targets) near(knot.pose.bodies[0]!.values[0]!, 30, TRIAL_SETTING.tolerance.angle, "the bar");
  });
});
