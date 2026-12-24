import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMoviePerformanceReader, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { checkEverydayScenes } from "../../checks/checkEverydayScenes";
import { checkPickupTakes } from "../../checks/checkPickupTakes";
import type { checkSceneTakes } from "../../checks/checkSceneTakes";
import { checkTourists } from "../../checks/checkTourists";
import { requireSceneResult } from "../../checks/requireSceneResult";
import { readPerformance } from "./readPerformance";

/** The session every take and reading of this file shares. */
const compiler: AutoMovieCompiler = new AutoMovieCompiler();
afterAll((): void => compiler.close());

/** A take compiles, poses and bakes its whole cast before it is read. */
const PLAY: number = 600_000;

/** The film's bounds of a contact site: the cup's rim at the mouth, and its axis from the vertical. */
const LIP: number = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;
const LEVEL: number = (AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE * Math.PI) / 180;

/** Household props taken up by the performers' own hands on every listed take. */
describe("household pickups on the published takes", () => {
  for (const take of [0, 1, 2, 3])
    test(`dressing-room take ${take}: the hat stays in the left hand from the counter to the crown`, { timeout: PLAY }, () => {
      const { performance } = checkPickupTakes.play(compiler, "dressing-room", take);
      const [entry] = checkPickupTakes.clear(compiler, performance, "cyd");
      const custody = checkPickupTakes.keep(performance, entry!, "hat");
      assert.equal(custody.side, "left");
      const dress = named(readPerformance.actions(performance, "cyd", false), "dress");
      assert.ok(custody.released > dress.interval.start, "the hat is still in hand as the dressing begins");
    });

  for (const take of [0, 1, 2, 3])
    test(`dinner take ${take}: every diner takes up and keeps the tableware as the dinner check reads it`, { timeout: PLAY }, () => {
      const played: checkSceneTakes.IPlayed = checkPickupTakes.play(compiler, "dinner", take);
      const { performance } = played;
      for (const [subject, prop] of [["ade", "platter"], ["ben", "platter"], ["cam", "spoon"], ["dee", "mug"]] as const) {
        const [entry] = checkPickupTakes.clear(compiler, performance, subject);
        checkPickupTakes.keep(performance, entry!, prop);
      }
      reader(checkEverydayScenes.READERS, "dinner")(played);
    });

  for (const take of [0, 2])
    test(`tourists take ${take}: the photographer takes the camera up and keeps it at her eye`, { timeout: PLAY }, () => {
      const played: checkSceneTakes.IPlayed = checkPickupTakes.play(compiler, "tourists", take);
      const [entry] = checkPickupTakes.clear(compiler, played.performance, "ivy");
      checkPickupTakes.keep(played.performance, entry!, "camera");
      reader(checkTourists.READERS, "tourists")(played);
    });

  test("left-luggage take 0: the tote stays in the hand that takes it up on each side of the counter", { timeout: PLAY }, () => {
    const { performance } = checkPickupTakes.play(compiler, "left-luggage", 0);
    for (const subject of ["att", "trv"]) {
      const [entry] = checkPickupTakes.clear(compiler, performance, subject);
      assert.equal(checkPickupTakes.keep(performance, entry!, "bag").subject, subject);
    }
  });

  for (const take of [0, 1, 3])
    test(`cafe take ${take}: both sitters carry their mugs level and drink at the rim`, { timeout: PLAY }, () => {
      const { performance } = checkPickupTakes.play(compiler, "cafe", take);
      for (const [subject, mug] of [["ana", "mugA"], ["ben", "mugB"]] as const) {
        const [entry] = checkPickupTakes.clear(compiler, performance, subject);
        const custody = checkPickupTakes.keep(performance, entry!, mug);
        const sip = named(readPerformance.actions(performance, subject, false), "handToFace");
        const atMouth: number = checkPickupTakes.cue(sip, "atMouth");
        assert.ok(custody.closed < atMouth && atMouth < custody.released, `${subject} drinks from the held ${mug}`);
        const frame = readPerformance.prop(performance, mug);
        for (const t of checkPickupTakes.times(custody.closed, atMouth))
          assert.ok(tilt(frame(t).rotation) <= LEVEL, `${subject}'s ${mug} tilts ${tilt(frame(t).rotation)} rad at ${t} s`);
        const lips: IAutoMovieVector3 = readPerformance.regionPoint(performance, subject, "mouth")(atMouth);
        const rim: IAutoMovieVector3 = requireSceneResult(readPerformance.site(performance, mug, "lip")(atMouth)).position;
        assert.ok(AutoMovieGeometryVector3.distance(rim, lips) <= LIP, `${subject}'s ${mug} rim at the mouth`);
        // The readings are not blind: a tipped mug and a rim off the lips fail.
        const tipped: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
          AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(30),
          frame(atMouth).rotation,
        );
        assert.ok(tilt(tipped) > LEVEL, "a mug tipped 30 degrees is read as tilted");
        assert.ok(
          AutoMovieGeometryVector3.distance({ ...rim, y: rim.y + 2 * LIP }, lips) > LIP,
          "a rim two bounds above the lips is read as off the mouth",
        );
      }
    });
});

/** The angle of a frame's up axis from the vertical, radians. */
function tilt(rotation: IAutoMovieQuaternion): number {
  const up: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 1, z: 0 });
  return Math.acos(Math.min(1, Math.max(-1, up.y / AutoMovieGeometryVector3.length(up))));
}

/** The first action of a program. */
function named(actions: readonly IAutoMoviePerformanceReader.IAction[], program: string): IAutoMoviePerformanceReader.IAction {
  const found = actions.find((candidate) => candidate.program === program);
  assert.ok(found, `${program} is performed`);
  return found;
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
