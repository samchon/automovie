import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { checkPickupTakes } from "../../checks/checkPickupTakes";
import { requireSceneResult } from "../../checks/requireSceneResult";
import { readPerformance } from "./readPerformance";

/** The session every take and reading of this file shares. */
const compiler: AutoMovieCompiler = new AutoMovieCompiler();
afterAll((): void => compiler.close());

/** A take compiles, poses and bakes its whole cast before it is read. */
const PLAY: number = 600_000;

/** The camera's screen at the nose bridge, metres. */
const TOUCH: number = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;

/** The lens's aim may turn from the framing target by a site's attitude. */
const AIM: number = (AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE * Math.PI) / 180;

/**
 * The snapshot's photographer takes the camera up from the counter and frames
 * the friend twice, on every take with both performers, every preceding
 * action and the counter.
 */
describe("the snapshot's photographs on the published takes", () => {
  for (const take of [0, 1, 2, 3])
    test(`snapshot take ${take}: the photographer frames the friend at both shutter presses`, { timeout: PLAY }, () => {
      const { performance } = checkPickupTakes.play(compiler, "snapshot", take);
      const [entry] = checkPickupTakes.clear(compiler, performance, "fay");
      const custody = checkPickupTakes.keep(performance, entry!, "camera");
      const shots = readPerformance.actions(performance, "fay", false).filter(({ program }) => program === "photograph");
      assert.equal(shots.length, 2, "two photographs");
      const face = readPerformance.regionPoint(performance, "gil", "face");
      const bridge = readPerformance.regionPoint(performance, "fay", "noseBridge");
      for (const shot of shots) {
        const stroke: number = checkPickupTakes.cue(shot, "atCamera");
        assert.ok(custody.closed < stroke && stroke <= custody.released, "the camera is in hand at the shutter");
        const lens: IAutoMovieRigidTransform = requireSceneResult(readPerformance.site(performance, "camera", "lens")(stroke));
        const screen: IAutoMovieVector3 = requireSceneResult(readPerformance.site(performance, "camera", "screen")(stroke)).position;
        const target: IAutoMovieVector3 = face(shot.interval.start);
        assert.ok(
          AutoMovieGeometryVector3.distance(screen, bridge(stroke)) <= TOUCH,
          `the screen is ${AutoMovieGeometryVector3.distance(screen, bridge(stroke))} m from the nose bridge at ${stroke} s`,
        );
        assert.ok(aim(lens, target) <= AIM, `the lens is ${aim(lens, target)} rad off the face at ${stroke} s`);
        // The readings are not blind: a target a metre aside and a screen off the bridge fail.
        assert.ok(aim(lens, { ...target, x: target.x + 1 }) > AIM, "a target a metre aside is read as off the aim");
        assert.ok(
          AutoMovieGeometryVector3.distance({ ...screen, y: screen.y + 2 * TOUCH }, bridge(stroke)) > TOUCH,
          "a screen two bounds above the bridge is read as off it",
        );
      }
    });
});

/** The angle between the lens's axis and the line from the lens to a target, radians. */
function aim(lens: IAutoMovieRigidTransform, target: IAutoMovieVector3): number {
  const axis: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(lens.rotation, { x: 0, y: 1, z: 0 });
  const line: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(target, lens.position);
  const cosine: number =
    AutoMovieGeometryVector3.dot(axis, line) / (AutoMovieGeometryVector3.length(axis) * AutoMovieGeometryVector3.length(line));
  return Math.acos(Math.min(1, Math.max(-1, cosine)));
}
