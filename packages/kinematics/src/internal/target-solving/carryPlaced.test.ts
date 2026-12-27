import assert from "node:assert/strict";
import { test } from "vitest";

import { readPose } from "../frame-moving/readPose";
import type { IMovement } from "../leg-solving/IMovement";
import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { withTimed } from "../test/trial/withTimed";
import { carryPlaced } from "./carryPlaced";
import { leadTargets } from "./leadTargets";

const OPEN = { x: { type: "open" }, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } as const;

test.each([
  ["stays where it was placed when one hold takes over from another", 1, 0.3],
  ["is carried over no time in which nothing holds it", 1.5, 0],
] as const)("a thing %s", (_, caught, expected): void => {
  withTimed({
    ...TRIAL_SETTING, gravity: { x: 0, y: 0, z: 0 }, id: "passed", end: atMoment("end"),
    bodies: [
      placeBody("post", createBlockRig({ id: "post", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] }), {}, true),
      placeBody("thing", createBlockRig({ id: "thing", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] })),
    ],
    statements: [
      momentAt("begin", 0), momentAt("left", 1), momentAt("caught", caught), momentAt("end", 3),
      meetAt("first", spanOf(atMoment("begin"), atMoment("left")), onBody("post"), onBody("thing"), { hold: OPEN }),
      meetAt("second", spanOf(atMoment("caught"), atMoment("end")), onBody("post"), onBody("thing"), { hold: OPEN }),
    ],
  }, (timed): void => {
    const { pieces } = acceptStaged(layBase(timed));
    const bodies = timed.staging.bodies.map((_body, body) => ({
      body, root: { position: { x: body === 1 ? 0.3 : 0, y: 0, z: 0 }, rotation: turnBy("x", 0) }, values: new Float64Array(0), velocity: null, rates: null,
    }));
    const posed = [{ second: 0.5, knot: { second: 0.5, pose: { bodies }, parts: [], asked: [] }, laid: [{ body: 1, root: true, coordinates: new Int32Array(0) }] }];
    const carried = acceptStaged(carryPlaced(timed, pieces, { second: 2, roots: [] }, posed, new Map()));
    const there = acceptStaged(readPose({ passes: timed.passes, staging: timed.staging, pieces: carried, bodies: [1], second: 2, side: "left" }));
    near(there.bodies[0]!.root.position.x, expected, 1e-9, "its place");
  });
});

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
