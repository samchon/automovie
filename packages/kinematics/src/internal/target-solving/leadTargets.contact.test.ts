import type { IAutoMovieFrameReference, IAutoMovieResolvedPose, IAutoMovieStagingBody, IAutoMovieStagingRelation } from "@automovie/interface";
import { test } from "vitest";

import { readPose } from "../frame-moving/readPose";
import type { IMovement } from "../leg-solving/IMovement";
import { firstWay } from "../leg-solving/firstWay";
import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createReachRig } from "../test/trial/createReachRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { withTimed } from "../test/trial/withTimed";
import { leadTargets } from "./leadTargets";

/** A block that begins beside a place on the ground, with its foot half a metre over it. */
const padAt = (x: number): IAutoMovieStagingBody => placeBody("pad", createBlockRig({
  id: "pad", half: { x: 0.06, y: 0.5, z: 0.1 }, mass: 1,
  sites: [{ id: "bottom", frame: { position: { x: 0, y: -0.5, z: 0 }, rotation: turnBy("z", 180) }, patch: { x: 0.06, z: 0.1 } }],
}), { place: { position: { x, y: 1, z: 0 }, rotation: TRIAL_ORIGIN.rotation } });

const APPROACH = { over: 0, approach: { from: atMoment("begin") } } as const;

/** Lead the second body to a contact that begins at 1 s and lasts to 1.5 s, and read it at some seconds. */
function lead(
  bodies: readonly IAutoMovieStagingBody[],
  contact: IAutoMovieStagingRelation,
  look: (at: (second: number, side: "left" | "right") => IAutoMovieResolvedPose.IBody) => void,
): void {
  withTimed({
    ...TRIAL_SETTING, id: "landing", end: atMoment("end"), bodies: [...bodies],
    statements: [momentAt("begin", 0), momentAt("lands", 1), momentAt("end", 1.5), contact],
  }, (timed): void => {
    let movement: IMovement = { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] };
    for (const step of timed.steps.keys())
      ({ movement } = leadTargets(timed, acceptStaged(firstWay(timed, movement, step)), step));
    look((second, side) => acceptStaged(readPose({
      passes: timed.passes, staging: timed.staging, bodies: [1], pieces: movement.pieces, second, side,
    })).bodies[0]!);
  });
}

test.each<readonly [string, IAutoMovieFrameReference]>([
  ["a stated place", onBody("ground", "floor")],
  ["the ground below a place", { type: "projected", from: onBody("shelf"), onto: ["ground"] }],
])("a thing without joints comes to %s within the approach and lies there from the contact on", (_name, place): void => {
  lead([
    placeGround(),
    padAt(0.4),
    placeBody("shelf", createBlockRig({ id: "shelf", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: null, sites: [] }), {
      place: { position: { x: 0, y: 3, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
    }, true),
  ], meetAt("rests", spanOf(atMoment("lands")), place, onBody("pad", "bottom"), { begin: APPROACH }), (at) => {
    // Halfway in time an approach that begins and ends at rest is halfway to its place.
    for (const [second, x, y] of [[0, 0.4, 1], [0.5, 0.2, 0.75], [1, 0, 0.5], [1.25, 0, 0.5], [1.5, 0, 0.5]] as const) {
      const { position } = at(second, "left").root;
      near(position.x, x, TRIAL_SETTING.tolerance.distance, `x at ${second} s`);
      near(position.y, y, TRIAL_SETTING.tolerance.distance, `y at ${second} s`);
    }
  });
});

/** What a speed may be off, metres per second and degrees per second: the tolerance of its place in a second. */
const { distance, angle } = TRIAL_SETTING.tolerance;

test("a thing that states the speed of its touch comes with it and stands behind it", (): void => {
  lead([placeGround(), padAt(0)], meetAt("rests", spanOf(atMoment("lands")), onBody("ground", "floor"), onBody("pad", "bottom"), {
    begin: { ...APPROACH, speed: 1 },
  }), (at) => {
    // A free fall of half a metre in one second ends with 1 m/s, and a quarter of it is done in half the time.
    for (const [second, y] of [[0, 1], [0.5, 0.875], [1, 0.5], [1.25, 0.5], [1.5, 0.5]] as const)
      near(at(second, "left").root.position.y, y, distance, `the height at ${second} s`);
    near(at(1, "left").velocity!.linear.y, -1, distance, "the speed of the touch");
    near(at(1, "right").velocity!.linear.y, 0, distance, "the speed behind it");
  });
});

// The tip of a bar of one metre lies half a metre lower at 30 degrees. There a turn moves it down by `cos 30°` metres for each radian.
test("a hinge that states the speed of its touch comes with it and stands behind it", (): void => {
  const open = { type: "open" } as const;
  lead([placeGround(), placeBody("arm", createReachRig("arm", ["x"], 1, 0), {}, true)], {
    type: "relation", id: "slaps", meet: "frames", during: spanOf(atMoment("lands")),
    a: offsetFrom(TRIAL_WORLD, { x: 0, y: -0.5, z: 0 }), b: onBody("arm", "tip"),
    hold: { x: open, z: open, turnX: open, turnY: open, turnZ: open }, begin: { ...APPROACH, speed: 0.5 },
  }, (at) => {
    for (const second of [1, 1.25, 1.5]) near(at(second, "left").values[0]!, 30, angle, `the hinge at ${second} s`);
    near(at(1, "left").rates![0]!, (0.5 / Math.sqrt(0.75)) * (180 / Math.PI), angle, "the rate of the touch");
    near(at(1, "right").rates![0]!, 0, angle, "the rate behind it");
  });
});
