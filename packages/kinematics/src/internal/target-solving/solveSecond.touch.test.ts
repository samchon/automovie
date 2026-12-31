import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieResolvedPose, IAutoMovieRig, IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsFramePlaying } from "../../services/AutoMovieKinematicsFramePlaying";
import { AutoMovieKinematicsMovementWriting } from "../../services/AutoMovieKinematicsMovementWriting";
import { placeFramesIn } from "../frame-moving/placeFramesIn";
import { readPose } from "../frame-moving/readPose";
import { playMovement } from "../leg-solving/playMovement";
import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { playRounds } from "../test/trial/playRounds";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { poseTarget } from "./poseTarget";
import { solveSecond } from "./solveSecond";

test("opposed sites on coupled branches agree at the solve, target knot and both sides of playback", () => {
  const misses: unknown[] = [];
  for (const sign of [-1, 1]) {
    // A half-metre arm reaches the other hinge at 30 degrees. The hinge
    // turns half as far and its mount supplies the other 15 degrees.
    const arm = createReachRig("branches", ["y"], 0.5, 0);
    const rig: IAutoMovieRig = {
      ...arm,
      links: [...arm.links, { id: "head", mass: null, solids: [] }],
      joints: [...arm.joints!, {
        id: "neck", parent: "root", child: "head",
        frame: { position: { x: sign / 4, y: 0, z: Math.sqrt(3) / 4 }, rotation: turnBy("y", sign * 15) },
        motion: { type: "axes", axes: [{
          id: "turn", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -30, most: 30 }, rest: 0,
        }] },
      }],
      couplings: [{
        id: "follow", type: "table", leader: { of: "h0" }, follower: { of: "neck" },
        rows: [{ leader: -170, follower: -30 }, { leader: -60, follower: -30 },
          { leader: 60, follower: 30 }, { leader: 170, follower: 30 }],
      }],
      sites: [...arm.sites!, {
        id: "cheek", material: "steel", surface: { type: "point" },
        on: { type: "link", id: "head", frame: { ...TRIAL_ORIGIN, rotation: turnBy("z", 180) } },
      }],
    };
    const touch = meetAt("touch", spanOf(atMoment("contact")), onBody("person", "tip"), onBody("person", "cheek"));
    const tolerance = { distance: 0.0005, angle: 0.5, time: 0.001 };
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING, gravity: TRIAL_ORIGIN.position, tolerance, id: "two-branches", end: atMoment("end"),
      bodies: [placeBody("person", rig, {}, true)],
      statements: [momentAt("begin", 0), momentAt("contact", 1), momentAt("end", 2), touch],
    };
    const { timed, movement, violations, detail } = playRounds(staging);
    const first = acceptStaged(playMovement(timed, {
      ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [],
    }));
    const index = timed.staging.statements.findIndex(({ statement }) => statement.id === "touch");
    const open = [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }];
    const raw = acceptStaged(solveSecond(timed, {
      unit: "touch", second: 1, pieces: first.pieces, open, stated: () => false, solved: [],
    }));
    const target = acceptStaged(poseTarget(timed, first, { second: 1, statements: [index], open, roots: [] }, [], [], []));
    assert.ok(target, detail);
    const placed = (pose: IAutoMovieResolvedPose) => acceptStaged(placeFramesIn({
      passes: timed.passes, staging: timed.staging, pose, frames: timed.staging.statements[index]!.frames, relations: [],
    }));
    const motion = acceptStaged(AutoMovieKinematicsMovementWriting.write(timed, movement, { name: "touch", loose: [], end: 2 }));
    const reader = acceptStaged(AutoMovieKinematicsFramePlaying.prepare({ motion, frames: [touch.a, touch.b], tolerance: tolerance.distance }));
    const observations = [
      { stage: "solve", frames: placed(raw.pose) },
      { stage: "target", frames: placed(target.knot.pose) },
      ...(["left", "right"] as const).flatMap((side) => {
        const pose = acceptStaged(readPose({
          passes: timed.passes, staging: timed.staging, pieces: movement.pieces, bodies: [0], second: 1, side,
        }));
        return [
          { stage: "joined " + side, frames: placed(pose) },
          { stage: "written " + side, frames: reader.read({ second: 1, side }) },
        ];
      }),
    ].map(({ stage, frames }) => {
      const a = frames[0]!.at;
      const b = frames[1]!.at;
      return { stage, a, b, distance: AutoMovieGeometryVector3.distance(a.position, b.position), angle: AutoMovieGeometryQuaternion.angle(a.rotation, b.rotation) };
    });
    const aligned = observations.every(({ distance, angle }) =>
      distance <= tolerance.distance && angle <= tolerance.angle * Math.PI / 180);
    if (violations.length || !aligned)
      misses.push({ sign, observations, detail });
  }
  assert.deepEqual(misses, []);
});
