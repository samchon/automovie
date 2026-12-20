import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieCoreKinematics } from "@automovie/core";
import type { IAutoMovieMotionHumanSegment, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { checkEverydayScenes } from "../../checks/checkEverydayScenes";
import { checkPickupTakes } from "../../checks/checkPickupTakes";
import type { checkSceneTakes } from "../../checks/checkSceneTakes";
import { checkTourists } from "../../checks/checkTourists";
import { requireSceneResult } from "../../checks/requireSceneResult";

/** A take compiles, poses and bakes its whole cast before it is read. */
const PLAY: number = 600_000;

/**
 * The tool's tip at the mouth from the arrival, and the cup's axis from
 * vertical, that the hand-to-face capture cases accept for drinking
 * (`handToFaceCases`: the rim within 15 mm of its region, the cup within 10
 * degrees of vertical, the level container of Mayer and Krechetnikov 2012
 * before a sip tilts it).
 */
const LIP: number = 0.015;
const LEVEL: number = (10 * Math.PI) / 180;

/**
 * Household props taken up by the performers' own hands on every listed take,
 * with the whole cast, every preceding action and every obstacle the scene
 * stages.
 *
 * Scenarios:
 *
 * 1. Dressing room, every take: the actor takes the hat up from the counter
 *    without an arm passing into the body and keeps it in the hand until she
 *    lets go of it on her head.
 * 2. Dinner, every take: all four diners take platter, spoon and mug up clear
 *    of their own bodies and keep them in hand, and the platter passes and the
 *    food reaches the mouth as the scene check reads them.
 * 3. Tourists on the first take and with the bodies exchanged: the photographer
 *    takes the camera up clear of her body and keeps it to her eye as the scene
 *    check reads it.
 * 4. Cafe on the first, reseeded and novice takes: both sitters take their
 *    mugs up clear of their bodies, carry them level and bring the rim to the
 *    mouth level; a mug tipped 30 degrees or a rim 30 mm off must fail.
 * 5. Left luggage on the first take: the attendant and then the traveller take
 *    the tote up clear of their own bodies and keep it in hand.
 */
describe("household pickups on the published takes", () => {
  for (const take of [0, 1, 2, 3])
    test(`dressing-room take ${take}: the hat stays in the left hand from the counter to the crown`, { timeout: PLAY }, () => {
      const { performance } = checkPickupTakes.play("dressing-room", take);
      const [entry] = checkPickupTakes.clear(performance, "cyd");
      const custody = checkPickupTakes.keep(performance, entry!, "hat");
      assert.equal(custody.side, "left");
      const dress = named(performance.segments("cyd"), "dress");
      assert.ok(custody.released > dress.offset, "the hat is still in hand as the dressing begins");
    });

  for (const take of [0, 1, 2, 3])
    test(`dinner take ${take}: every diner takes up and keeps the tableware as the dinner check reads it`, { timeout: PLAY }, () => {
      const played: checkSceneTakes.IPlayed = checkPickupTakes.play("dinner", take);
      const { performance } = played;
      for (const [subject, prop] of [["ade", "platter"], ["ben", "platter"], ["cam", "spoon"], ["dee", "mug"]] as const) {
        const [entry] = checkPickupTakes.clear(performance, subject);
        checkPickupTakes.keep(performance, entry!, prop);
      }
      reader(checkEverydayScenes.READERS, "dinner")(played);
    });

  for (const take of [0, 2])
    test(`tourists take ${take}: the photographer takes the camera up and keeps it at her eye`, { timeout: PLAY }, () => {
      const played: checkSceneTakes.IPlayed = checkPickupTakes.play("tourists", take);
      const [entry] = checkPickupTakes.clear(played.performance, "ivy");
      checkPickupTakes.keep(played.performance, entry!, "camera");
      reader(checkTourists.READERS, "tourists")(played);
    });

  test("left-luggage take 0: the tote stays in the hand that takes it up on each side of the counter", { timeout: PLAY }, () => {
    const { performance } = checkPickupTakes.play("left-luggage", 0);
    for (const subject of ["att", "trv"]) {
      const [entry] = checkPickupTakes.clear(performance, subject);
      assert.equal(checkPickupTakes.keep(performance, entry!, "bag").subject, subject);
    }
  });

  for (const take of [0, 1, 3])
    test(`cafe take ${take}: both sitters carry their mugs level and drink at the rim`, { timeout: PLAY }, () => {
      const { performance } = checkPickupTakes.play("cafe", take);
      for (const [subject, mug] of [["ana", "mugA"], ["ben", "mugB"]] as const) {
        const [entry] = checkPickupTakes.clear(performance, subject);
        const custody = checkPickupTakes.keep(performance, entry!, mug);
        const sip: IAutoMovieMotionHumanSegment = named(performance.segments(subject), "handToFace");
        const atMouth: number = checkPickupTakes.cue(sip, "atMouth");
        assert.ok(custody.closed < atMouth && atMouth < custody.released, `${subject} drinks from the held ${mug}`);
        const frame = performance.prop(mug);
        for (const t of checkPickupTakes.times(custody.closed, atMouth))
          assert.ok(tilt(frame(t).rotation) <= LEVEL, `${subject}'s ${mug} tilts ${tilt(frame(t).rotation)} rad at ${t} s`);
        const mouth = sip.context.body.surfaces.regions.mouth;
        const place = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(mouth);
        const lips: IAutoMovieVector3 = place(performance.bones(subject)(atMouth)[AutoMovieGeometryBoneIndex[mouth.bone]]!);
        const rim: IAutoMovieVector3 = requireSceneResult(performance.site(mug, "lip")(atMouth)).position;
        assert.ok(AutoMovieGeometryVector3.distance(rim, lips) <= LIP, `${subject}'s ${mug} rim at the mouth`);
        // The readings are not blind: a tipped mug and a rim off the lips fail.
        const tipped: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
          AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(30),
          frame(atMouth).rotation,
        );
        assert.ok(tilt(tipped) > LEVEL, "a mug tipped 30 degrees is read as tilted");
        assert.ok(
          AutoMovieGeometryVector3.distance({ ...rim, y: rim.y + 2 * LIP }, lips) > LIP,
          "a rim 30 mm above the lips is read as off the mouth",
        );
      }
    });
});

/** The angle of a frame's up axis from the vertical, radians. */
function tilt(rotation: IAutoMovieQuaternion): number {
  const up: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 1, z: 0 });
  return Math.acos(Math.min(1, Math.max(-1, up.y / AutoMovieGeometryVector3.length(up))));
}

/** The first segment of an action. */
function named(segments: readonly IAutoMovieMotionHumanSegment[], name: string): IAutoMovieMotionHumanSegment {
  const segment: IAutoMovieMotionHumanSegment | undefined = segments.find((candidate) => candidate.name === name);
  assert.ok(segment, `${name} is performed`);
  return segment;
}

/** A scene check's reader for one scene. */
function reader(
  readers: readonly checkSceneTakes.IReader[],
  scene: string,
): checkSceneTakes.IReader["read"] {
  const found: checkSceneTakes.IReader | undefined = readers.find((candidate) => candidate.scene === scene);
  assert.ok(found, `${scene} has a scene check`);
  return found.read;
}
