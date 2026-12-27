import type { IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { lineCurve } from "../curve-writing/lineCurve";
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
import { poseTarget } from "./poseTarget";

const OPEN = { x: { type: "open" }, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } as const;

test.each([
  ["stays where it was placed when one hold takes over from another", 1, 0.3],
  ["is carried over no time in which nothing holds it", 1.5, 0],
] as const)("a thing %s", (_, caught, expected): void => {
  const there = carryThing(caught, { position: { x: 0.3, y: 0, z: 0 }, rotation: turnBy("x", 0) }, new Map());
  near(there.position.x, expected, 1e-9, "its place");
});

test("a turn that was wished is kept where the mass knows only the place, and fades until the mass leads again", (): void => {
  const { position, rotation } = carryThing(1, { position: { x: 0, y: 0, z: 0 }, rotation: turnBy("x", 40) }, new Map([[3, [1]]]));
  near(position.x, 0, 1e-9, "its place");
  // 1 s of the 2.5 s from the wish to the change is left.
  near(rotation.x, turnBy("x", 16).x, 1e-9, "its turn");
});

test.each([-0.05, 0.05])("a held turn of %i degrees still places the end of a two metre link", (angle) => {
  const wanted = turnBy("y", angle);
  const { rotation } = carryThing(1, { ...TRIAL_ORIGIN, rotation: wanted }, new Map());
  near(4 * rotation.y * rotation.w, 4 * wanted.y * wanted.w, 1e-9, "tip x");
  const released = carryThing(1.5, { ...TRIAL_ORIGIN, rotation: wanted }, new Map());
  near(released.rotation.y, 0, 1e-9, "a free root begins anew");
});

test("a delayed target reads the previous movement while the held root starts at its new place", () => {
  const block = createBlockRig({ id: "block", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  withTimed({
    ...TRIAL_SETTING, gravity: { x: 0, y: 0, z: 0 }, id: "lag", end: atMoment("end"),
    bodies: [placeBody("post", block, {}, true), placeBody("thing", block), placeBody("follower", block)],
    statements: [
      momentAt("begin", 0), momentAt("held", 1), momentAt("now", 3), momentAt("end", 4),
      meetAt("support", spanOf(atMoment("begin")), onBody("post"), onBody("thing"), { hold: OPEN }),
      {
        type: "goal", id: "behind", when: { type: "moment", at: atMoment("now") },
        roots: ["follower"],
        aim: {
          type: "measure",
          measure: {
            type: "distance", from: { type: "delayed", frame: onBody("thing"), seconds: 1 },
            to: onBody("follower"), along: { x: 1, y: 0, z: 0 },
          },
          within: { least: 0, most: 0 },
        },
      },
    ],
  }, (timed) => {
    const base = acceptStaged(layBase(timed));
    const pieces = base.pieces.map((one) => one.body !== 1 ? one : {
      ...one, place: lineCurve("place", 0, 4, [0, 0, 0], [4, 0, 0]),
    });
    const root = { ...TRIAL_ORIGIN, position: { x: 1.3, y: 0, z: 0 } };
    const bodies = [{ body: 1, root, values: new Float64Array(), velocity: null, rates: null }];
    const knot = { second: 1, pose: { bodies }, parts: [], asked: [] };
    const laid = [{ body: 1, root: true, coordinates: new Int32Array() }];
    const placed = acceptStaged(carryPlaced(timed, pieces, { second: 3 }, [{ second: 1, knot, laid }], new Map()));
    const statement = timed.staging.statements.findIndex(({ statement }) => statement.id === "behind");
    const open = [{ body: 2, root: true, coordinates: new Int32Array() }];
    const target = acceptStaged(poseTarget(
      timed, { ...base, pieces, placed }, { second: 3, statements: [statement], open, roots: [2] }, [], [knot], [],
    ));
    assert.ok(target);
    near(target.near.bodies.find(({ body }) => body === 1)!.root.position.x, 3.3, 1e-9, "current root");
    near(target.knot.pose.bodies.find(({ body }) => body === 2)!.root.position.x, 2, TRIAL_SETTING.tolerance.distance, "past root");
    assert.ok(target.knot.parts.some(({ answers }) =>
      answers.some((one) => one.statement === statement && one.outcome.type === "met")));
  });
});

/** Read at 2 s the root of a thing that two holds bear one after the other and that a target placed at 0.5 s. */
function carryThing(caught: number, root: IAutoMovieRigidTransform, changed: ReadonlyMap<number, readonly number[]>): IAutoMovieRigidTransform {
  return withTimed({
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
  }, (timed) => {
    const { pieces } = acceptStaged(layBase(timed));
    const bodies = timed.staging.bodies.map((_body, body) => ({
      body, root: body === 1 ? root : TRIAL_ORIGIN, values: new Float64Array(0), velocity: null, rates: null,
    }));
    const posed = [{ second: 0.5, knot: { second: 0.5, pose: { bodies }, parts: [], asked: [] }, laid: [{ body: 1, root: true, coordinates: new Int32Array(0) }] }];
    const carried = acceptStaged(carryPlaced(timed, pieces, { second: 2 }, posed, changed));
    return acceptStaged(readPose({ passes: timed.passes, staging: timed.staging, pieces: carried, bodies: [1], second: 2, side: "left" })).bodies[0]!.root;
  });
}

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
