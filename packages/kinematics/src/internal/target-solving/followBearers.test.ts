import type { IAutoMovieDirections, IAutoMovieRigidTransform, IAutoMovieStagingRelation } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMovement } from "../leg-solving/IMovement";
import { firstWay } from "../leg-solving/firstWay";
import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { leadTargets } from "./leadTargets";

/** Seconds at which the second arm takes the load, and at which the first one lets it go. */
const [TAKES, PARTS] = [1, 1.2];
/** Metres of the load above the shoulders where it is taken. It begins higher and nearer to the first arm. */
const HEIGHT: number = 1.1;
/** Half a turn about the upright axis, which lets the second arm come from the other side. */
const FACING: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 3 }, rotation: { x: 0, y: 1, z: 0, w: 0 } };
/** The second arm keeps the turn at which it takes the load, so both arms fix it as a whole. */
const KEPT = { type: "kept", at: atMoment("takes") } as const;
const TAKEN: IAutoMovieDirections = { turnX: KEPT, turnY: KEPT, turnZ: KEPT };
/** Degrees at which each hinge rests, so that no arm is stretched. */
const REST: number = -25;

test("a load that two arms hold stays where they took it until the first one lets go", (): void => {
  const holds = (id: string, during: IAutoMovieStagingRelation["during"], hold?: IAutoMovieDirections): IAutoMovieStagingRelation => ({
    type: "relation", id: `${id}Holds`, during, a: onBody(id, "tip"), b: onBody("load"), meet: "frames", ...(hold === undefined ? {} : { hold }),
  });
  withTimed({
    ...TRIAL_SETTING, id: "passes", end: atMoment("end"),
    bodies: [
      placeBody("first", createReachRig("first", ["x", "x", "x"], 0.7, REST), { values: [{ of: "h0", value: -70 }] }, true),
      placeBody("second", createReachRig("second", ["x", "x", "x"], 0.7, REST), { place: FACING, values: [{ of: "h0", value: -60 }] }, true),
      placeBody("load", createBlockRig({ id: "load", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 0.3, sites: [] }), { in: onBody("first", "tip"), place: TRIAL_ORIGIN }),
    ],
    statements: [
      momentAt("begin", 0), momentAt("takes", TAKES), momentAt("parts", PARTS), momentAt("end", 2),
      holds("first", spanOf(atMoment("begin"), atMoment("parts"))), holds("second", spanOf(atMoment("takes"), atMoment("end")), TAKEN),
      goalOnPlace("there", atMoment("takes"), onBody("load"), { x: 0, y: HEIGHT, z: 1.5 }),
    ],
  }, (timed): void => {
    const step: number = timed.steps.findIndex(({ stretches }) => stretches.some(({ body }) => body === 0));
    const base: IMovement = { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] };
    const { targets } = leadTargets(timed, acceptStaged(firstWay(timed, base, step)), step);
    const [taken, left] = [TAKES, PARTS].map((second) => targets.find((one) => one.second === second)?.knot.pose);
    assert.ok(taken !== undefined && left !== undefined);
    const facts: string = JSON.stringify([taken, left].map(({ bodies }) => bodies.map(({ root, values }) => [root.position, [...values]])));
    near(taken.bodies[2]!.root.position.y, HEIGHT,TRIAL_SETTING.tolerance.distance, facts);
    for (const axis of ["x", "y", "z"] as const)
      near(left.bodies[2]!.root.position[axis], taken.bodies[2]!.root.position[axis], TRIAL_SETTING.tolerance.distance, facts);
    for (const body of [0, 1])
      for (const [joint, value] of taken.bodies[body]!.values.entries())
        near(left.bodies[body]!.values[joint]!, value, TRIAL_SETTING.tolerance.angle, `${body} ${joint} ${facts}`);
  });
});
