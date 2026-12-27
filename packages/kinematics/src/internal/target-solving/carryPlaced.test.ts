import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMovement } from "../leg-solving/IMovement";
import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { turnBy } from "../test/trial/turnBy";
import { withTimed } from "../test/trial/withTimed";
import { leadTargets } from "./leadTargets";

test.each(["x", "y", "z"] as const)("a wish for the place of one corner leaves a thing turned about %s as the wish before it", (axis): void => {
  const corner = { x: 0.1, y: 0.1, z: 0.1 };
  const place = { x: 0.3, y: 0.5, z: 0 };
  const rotation = turnBy(axis, 40);
  withTimed({
    ...TRIAL_SETTING, gravity: { x: 0, y: 0, z: 0 }, id: "turned", end: atMoment("end"),
    bodies: [placeBody("thing", createBlockRig({ id: "thing", half: corner, mass: 1, sites: [{ id: "corner", frame: { ...TRIAL_ORIGIN, position: corner } }] }))],
    statements: [
      momentAt("begin", 0), momentAt("turned", 1), momentAt("placed", 2), momentAt("end", 3),
      { type: "goal", id: "turns", when: { type: "moment", at: atMoment("turned") }, aim: { type: "frame", in: offsetFrom(TRIAL_WORLD, place, rotation), frame: onBody("thing", "corner") } },
      // Its turns are open. The thing began unturned.
      goalOnPlace("stays", atMoment("placed"), onBody("thing", "corner"), place),
    ],
  }, (timed): void => {
    const base: IMovement = { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] };
    const step: number = timed.steps.findIndex(({ stretches }) => stretches.some(({ body }) => body === 0));
    const { targets } = leadTargets(timed, base, step);
    assert.deepEqual(targets.map(({ second }) => second), [1, 2]);
    for (const { second, knot: { pose: { bodies: [thing] } } } of targets)
      near(thing!.root.rotation[axis], rotation[axis], 1e-6, `its turn at ${second}`);
  });
});
