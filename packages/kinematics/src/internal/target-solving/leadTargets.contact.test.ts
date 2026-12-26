import type { IAutoMovieFrameReference } from "@automovie/interface";
import { test } from "vitest";

import { readPose } from "../frame-moving/readPose";
import type { IMovement } from "../leg-solving/IMovement";
import { firstWay } from "../leg-solving/firstWay";
import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { withTimed } from "../test/trial/withTimed";
import { leadTargets } from "./leadTargets";

test.each<readonly [string, IAutoMovieFrameReference]>([
  ["a stated place", onBody("ground", "floor")],
  ["the ground below a place", { type: "projected", from: onBody("shelf"), onto: ["ground"] }],
])("a thing without joints comes to %s within the approach and lies there from the contact on", (_name, place): void => {
  withTimed({
    ...TRIAL_SETTING, id: "landing", end: atMoment("end"),
    bodies: [
      placeGround(),
      placeBody("pad", createBlockRig({
        id: "pad", half: { x: 0.06, y: 0.5, z: 0.1 }, mass: 1,
        sites: [{ id: "bottom", frame: { position: { x: 0, y: -0.5, z: 0 }, rotation: turnBy("z", 180) }, patch: { x: 0.06, z: 0.1 } }],
      }), { place: { position: { x: 0.4, y: 1, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
      placeBody("shelf", createBlockRig({ id: "shelf", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: null, sites: [] }), {
        place: { position: { x: 0, y: 3, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
      }, true),
    ],
    statements: [
      momentAt("begin", 0), momentAt("lands", 1), momentAt("end", 1.5),
      meetAt("rests", spanOf(atMoment("lands")), place, onBody("pad", "bottom"), { begin: { over: 0, approach: { from: atMoment("begin") } } }),
    ],
  }, (timed): void => {
    let movement: IMovement = { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] };
    for (const step of timed.steps.keys())
      ({ movement } = leadTargets(timed, acceptStaged(firstWay(timed, movement, step)), step));
    // Halfway in time an approach that begins and ends at rest is halfway to its place.
    for (const [second, x, y] of [[0, 0.4, 1], [0.5, 0.2, 0.75], [1, 0, 0.5], [1.25, 0, 0.5], [1.5, 0, 0.5]] as const) {
      const { position } = acceptStaged(readPose({
        passes: timed.passes, staging: timed.staging, bodies: [1], pieces: movement.pieces, second, side: "left",
      })).bodies[0]!.root;
      near(position.x, x, TRIAL_SETTING.tolerance.distance, `x at ${second} s`);
      near(position.y, y, TRIAL_SETTING.tolerance.distance, `y at ${second} s`);
    }
  });
});
