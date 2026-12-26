import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { firstWay } from "../leg-solving/firstWay";
import { moveRound } from "../leg-solving/moveRound";
import { layBase } from "../root-carrying/layBase";
import { leadTargets } from "../target-solving/leadTargets";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBarLink } from "../test/trial/createBarLink";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { withTimed } from "../test/trial/withTimed";
import { hearMasses } from "./hearMasses";
import { massAt } from "./massAt";

const POST: number = 1;

/** A trunk of 9 kg that turns over a foot of 1 kg. Its root is the ankle, 0.1 m over the sole. */
function createPostRig(): IAutoMovieRig {
  const bar = (id: string, from: number, to: number, mass: number): ReturnType<typeof createBarLink> =>
    createBarLink({ id, from: { x: 0, y: from, z: 0 }, to: { x: 0, y: to, z: 0 }, radius: 0.05, material: "surface", mass, centre: 0.5, gyration: 0.3 });
  return {
    type: "rig", id: "post",
    materials: [{ id: "surface", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
    links: [bar("trunk", 0, 1, 9), bar("foot", -0.1, 0, 1)],
    joints: [{
      id: "ankle", parent: "trunk", child: "foot", frame: TRIAL_ORIGIN,
      motion: { type: "axes", axes: [{ id: "bend", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -40, most: 40 }, rest: 0 }] },
    }],
    sites: [{
      id: "sole", material: "surface",
      surface: { type: "patch", outline: [{ x: -0.1, z: -0.1 }, { x: 0.1, z: -0.1 }, { x: 0.1, z: 0.1 }, { x: -0.1, z: 0.1 }] },
      on: { type: "link", id: "foot", frame: { position: { x: 0, y: -0.1, z: 0 }, rotation: turnBy("x", 180) } },
    }],
  };
}

/** Work on the first way of the post, whose ankle is wanted over the middle of its sole at half a second. */
function onPost(work: (timed: ITimed, first: IMovement, step: number) => void): void {
  withTimed({
    ...TRIAL_SETTING, id: "lean", end: atMoment("end"),
    bodies: [placeGround(), placeBody("post", createPostRig(), { place: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.1, z: 0 } } })],
    statements: [
      momentAt("begin", 0), momentAt("middle", 0.5), momentAt("end", 1),
      meetAt("stands", spanOf(atMoment("begin"), atMoment("end")), onBody("ground", "floor"), onBody("post", "sole")),
      goalOnPlace("place", atMoment("middle"), onBody("post"), { x: 0, y: 0.1, z: 0 }),
    ],
  }, (timed) => {
    const step: number = timed.steps.findIndex(({ stretches }) => stretches.some(({ body }) => body === POST));
    work(timed, acceptStaged(firstWay(timed, { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] }, step)), step);
  });
}

test("a pose whose root has a stated place hears where its mass is only at a second at which that misses it", (): void => {
  onPost((timed, first, step) => {
    const { movement, held } = moveRound(timed, first, first, step, [], "/0");
    assert.deepEqual(held, []);
    const place: number = timed.staging.statements.findIndex(({ statement }) => statement.type === "goal");
    const target = (second: number) => ({ second, laid: [{ body: POST, root: true, coordinates: Int32Array.of(0) }] });
    const heardAt = (missed: readonly number[], ...seconds: readonly number[]): readonly number[] =>
      [...acceptStaged(hearMasses(timed, movement, missed.map((second) => ({ statement: place, second })), seconds.map(target)))].flatMap(
        ([second, places]) => places.some(({ centre }) => centre.every((one) => one !== null)) ? [second] : [],
      );
    assert.deepEqual(heardAt([0.5], 0.5), [0.5]);
    assert.deepEqual(heardAt([], 0.5), []);
    // At the end the sole alone holds it, and the ankle lies between that and the root.
    assert.deepEqual(heardAt([1], 0.5, 1), []);
  });
});

test("a pose that hears its mass ahead leans over it and keeps its root at its place", (): void => {
  onPost((timed, first, step) => {
    const ahead: AutoMovieKinematicsPoseSolve.IMassPlace = { bodies: Int32Array.of(POST), centre: [null, null, 0.02], velocity: null, edges: [], rank: 1e6 };
    const [upright, leant] = [undefined, new Map([[0.5, [ahead]]])].map((heard) => {
      const { knot: { pose } } = leadTargets(timed, first, step, [], heard).targets.find(({ second }) => second === 0.5)!;
      const { centre } = acceptStaged(massAt(timed.passes, timed.staging, pose, [POST]));
      return { root: pose.bodies.find(({ body }) => body === POST)!.root.position, centre };
    });
    const { distance } = TRIAL_SETTING.tolerance;
    for (const [{ root, centre }, wanted] of [[upright!, 0], [leant!, 0.02]] as const) {
      near(root.z, 0, distance, "root");
      near(root.y, 0.1, distance, "height of the root");
      near(centre.z, wanted, distance, "centre");
    }
  });
});
