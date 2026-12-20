import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieCoreFilmTolerance, AutoMovieCoreKinematics } from "@automovie/core";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanSegment,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieMotionHumanPerformance } from "@automovie/motions";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { checkPickupTakes } from "../../checks/checkPickupTakes";
import { requireSceneResult } from "../../checks/requireSceneResult";

/** A take compiles, poses and bakes its whole cast before it is read. */
const PLAY: number = 600_000;

/**
 * The camera's screen at the nose bridge, metres: the bound the Tourists
 * photograph check reads the same viewfinder hold by (`checkTourists`).
 */
const TOUCH: number = 0.01;

/** The lens's aim may turn from the framing target by a site's attitude. */
const AIM: number = (AutoMovieCoreFilmTolerance.SITE_ATTITUDE * Math.PI) / 180;

/**
 * The snapshot's photographer takes the camera up from the counter and frames
 * the friend twice, on every take with both performers, every preceding
 * action and the counter.
 *
 * The aim is read as Drake's `GazeTargetConstraint` reads a gaze: the target
 * lies ahead of the lens along its axis, within a cone about it, here the
 * site's attitude. The lens turns to the target sampled on the photograph's
 * entry (ozz `IKAimJob`'s forward axis brought onto the target).
 *
 * Scenarios, every take:
 *
 * 1. The photographer takes the camera up clear of his body and keeps it in
 *    hand through both photographs.
 * 2. At each shutter press the camera's screen is at his nose bridge and its
 *    lens points at the friend's face; a target moved a metre aside and a
 *    screen 20 mm off the bridge must fail the same readings.
 */
describe("the snapshot's photographs on the published takes", () => {
  for (const take of [0, 1, 2, 3])
    test(`snapshot take ${take}: the photographer frames the friend at both shutter presses`, { timeout: PLAY }, () => {
      const { performance } = checkPickupTakes.play("snapshot", take);
      const [entry] = checkPickupTakes.clear(performance, "fay");
      const custody = checkPickupTakes.keep(performance, entry!, "camera");
      const shots = performance.segments("fay").filter(({ name }) => name === "photograph");
      assert.equal(shots.length, 2, "two photographs");
      const face = locate(performance, "gil", "face");
      const bridge = locate(performance, "fay", "noseBridge");
      for (const shot of shots) {
        const stroke: number = checkPickupTakes.cue(shot, "stroke");
        assert.ok(custody.closed < stroke && stroke <= custody.released, "the camera is in hand at the shutter");
        const lens: IAutoMovieRigidTransform = requireSceneResult(performance.site("camera", "lens")(stroke));
        const screen: IAutoMovieVector3 = requireSceneResult(performance.site("camera", "screen")(stroke)).position;
        const target: IAutoMovieVector3 = face(shot.offset);
        assert.ok(
          AutoMovieGeometryVector3.distance(screen, bridge(stroke)) <= TOUCH,
          `the screen is ${AutoMovieGeometryVector3.distance(screen, bridge(stroke))} m from the nose bridge at ${stroke} s`,
        );
        assert.ok(aim(lens, target) <= AIM, `the lens is ${aim(lens, target)} rad off the face at ${stroke} s`);
        // The readings are not blind: a target a metre aside and a screen off the bridge fail.
        assert.ok(aim(lens, { ...target, x: target.x + 1 }) > AIM, "a target a metre aside is read as off the aim");
        assert.ok(
          AutoMovieGeometryVector3.distance({ ...screen, y: screen.y + 2 * TOUCH }, bridge(stroke)) > TOUCH,
          "a screen 20 mm above the bridge is read as off it",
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

/** A performer's surface region in the world at a film second. */
function locate(
  performance: AutoMovieMotionHumanPerformance,
  subject: string,
  region: AutoMovieHumanoidRegion,
): (t: number) => IAutoMovieVector3 {
  const segment: IAutoMovieMotionHumanSegment | undefined = performance.segments(subject)[0];
  assert.ok(segment, `${subject} performs`);
  const surface = segment.context.body.surfaces.regions[region];
  const place = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(surface);
  const bones = performance.bones(subject);
  const bone: number = AutoMovieGeometryBoneIndex[surface.bone];
  return (t: number): IAutoMovieVector3 => place(bones(t)[bone]!);
}
