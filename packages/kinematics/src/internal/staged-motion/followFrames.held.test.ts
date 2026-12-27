import { AutoMovieGeometryQuaternion, AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieFrameReference } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsFramePlaying } from "../../services/AutoMovieKinematicsFramePlaying";
import { AutoMovieKinematicsMovementWriting } from "../../services/AutoMovieKinematicsMovementWriting";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { playRounds } from "../test/trial/playRounds";
import { spanOf } from "../test/trial/spanOf";

/** Metres by which the way rises, and by which it goes ahead. */
const FAR: number = 1;

test("a frame held at the begin stays the stated start for whoever reads the finished movement", (): void => {
  const flyer: IAutoMovieFrameReference = onBody("flyer");
  const start: IAutoMovieFrameReference = { type: "held", frame: flyer, at: atMoment("begin") };
  const height: number = 2;
  const { timed, movement } = playRounds({
    ...TRIAL_SETTING, id: "rises", end: atMoment("end"),
    bodies: [placeBody("flyer", createBlockRig({ id: "flyer", half: { x: 0.2, y: 0.05, z: 0.2 }, mass: 1, sites: [] }), {
      place: { ...TRIAL_ORIGIN, position: { x: 0, y: height, z: 0 } },
    })],
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      {
        type: "path", id: "flies", during: spanOf(atMoment("begin"), atMoment("end")), pace: { type: "keyed" },
        course: {
          type: "points", frame: flyer, in: start,
          points: [{ at: atMoment("begin"), place: { x: 0, y: 0, z: 0 } }, { at: atMoment("end"), place: { x: 0, y: FAR, z: FAR } }],
          // It starts level, and its way turns it up by 45 degrees at once.
          attitude: { type: "along", axis: { x: 0, y: 0, z: 1 }, upright: { x: 0, y: 1, z: 0 } },
        },
      },
    ],
  });
  const motion = acceptStaged(AutoMovieKinematicsMovementWriting.write(timed, movement, { name: "rises", loose: [] }));
  assert.ok(motion);
  const nested: IAutoMovieFrameReference = {
    type: "held", at: atMoment("begin"),
    frame: { type: "held", frame: flyer, at: atMoment("end") },
  };
  const reader = acceptStaged(AutoMovieKinematicsFramePlaying.prepare({ motion, frames: [flyer, start, nested], tolerance: TRIAL_SETTING.tolerance.distance }));

  const [goes, held, future] = reader.read({ second: 1, side: "left" });
  assert.ok(goes && held && future);
  assert.deepEqual(future.at, goes.at);
  assert.deepEqual(future.velocity, held.velocity);
  for (const second of [0.5, 0, 1]) {
    const read = reader.read({ second, side: "right" });
    assert.deepEqual(read[2], future);
    assert.deepEqual(read[1], held);
  }
  near(AutoMovieGeometryQuaternion.angle(held.at.rotation, TRIAL_ORIGIN.rotation), 0, 1e-6, "turn of the held frame");
  const { x, y, z } = AutoMovieGeometryRigidTransform.preparePoint(AutoMovieGeometryRigidTransform.inverse(held.at))(goes.at.position);
  // In a frame that the way itself has turned by 45 degrees the last mark would lie 1.08 m off.
  near(x, 0, 0.001, "last mark aside");
  near(y, FAR, 0.001, "height of the last mark");
  near(z, FAR, 0.001, "way to the last mark");
});
