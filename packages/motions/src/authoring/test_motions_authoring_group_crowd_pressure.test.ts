import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanGroup,
  IAutoMovieMotionHumanObstacle,
  IAutoMovieSteerCrowd,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanGroup } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";

/**
 * Pins prepared human steering with an authored planar contact response.
 *
 * Scenarios
 *
 * 1. A receding wall overlaps the shoulder disc briefly. A normal force on
 *    that overlap leaves an outward displacement on the accepted travel frame.
 * 2. A persistent overlap between two shoulder discs refuses human travel
 *    even when a pressure law is present.
 * 3. An invalid pressure coefficient refuses on its input axis.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the transient overlap, persistent refusal, and coefficient boundary.
 * @evidence contracts/development/testing.md#behavioral-verification Reads prepared travel frames and refusals from the public group command.
 * @evidence contracts/development/testing.md#independent-expectations The authored shoulder breadth and wall motion fix the overlap and its outward normal. Coincident starts force persistent overlap independently of the pace draw.
 */
export async function test_motions_authoring_group_crowd_pressure(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const start: number = 2;
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const destination: IAutoMovieVector3 = { x: 0, y: 0, z: 3 };
  const panic: IAutoMovieSteerCrowd.IPanic = {
    body: 1000,
    friction: 0,
    speed: 1,
  };
  const request: IAutoMovieMotionHumanGroup.ICrowd = {
    ensemble: AutoMovieMotionHumanGroup.create({
      id: "pressure",
      seed: "receding",
      count: 1,
      bodies: [body],
      places: [{ at: origin, yaw: 0 }],
    }),
    goals: [[destination]],
    gait: "walk",
    start,
    end: start + 0.5,
    mood: "panic",
    panic,
  };
  const radius: number =
    body.measure.shoulderHalfWidth + body.measure.upperArmRadius;
  const depth: number = AutoMovieEngineFilmTolerance.REFINEMENT * 0.8;
  const face: number = -radius + depth;
  const wall: IAutoMovieMotionHumanObstacle = {
    subject: "recedingWall",
    bottom: 0,
    top: 2,
    footprint: [
      { x: face - 1, y: 0, z: -2 },
      { x: face, y: 0, z: -2 },
      { x: face, y: 0, z: 2 },
      { x: face - 1, y: 0, z: 2 },
    ],
    // The 0.8 mm overlap clears before the second integration knot.
    motion: (t: number): IAutoMovieMotionHumanObstacle.IMotionResult => ({
      position: { x: -0.06 * (t - start), y: 0, z: 0 },
      yaw: 0,
    }),
  };
  const pressed: IAutoMovieMotionHumanGroup.ICrowdResult =
    AutoMovieMotionHumanGroup.crowd({ ...request, obstacles: [wall] });
  const unforced: IAutoMovieMotionHumanGroup.ICrowdResult =
    AutoMovieMotionHumanGroup.crowd({
      ...request,
      obstacles: [wall],
      panic: { ...panic, body: 0 },
    });
  if (!pressed.success) throw new Error(pressed.reason);
  if (!unforced.success) throw new Error(unforced.reason);
  const samples = pressed.trajectories[0]!.frame.samples;
  const reference = unforced.trajectories[0]!.frame.samples;
  TestValidator.predicate(
    "the prepared normal response moves away from the receding wall",
    samples[0]?.x === origin.x &&
      samples.at(-1)?.time === request.end &&
      samples.some(({ x }, i): boolean => x > reference[i]!.x + 1e-6),
  );

  const overlap: IAutoMovieMotionHumanGroup.ICrowdResult =
    AutoMovieMotionHumanGroup.crowd({
      ...request,
      ensemble: AutoMovieMotionHumanGroup.create({
        ...request.ensemble.input,
        count: 2,
        places: [
          { at: origin, yaw: 0 },
          { at: origin, yaw: 0 },
        ],
      }),
      goals: [[destination], [destination]],
    });
  TestValidator.predicate(
    "persistent shoulder overlap still refuses a travel station",
    !overlap.success &&
      overlap.kind === "participant" &&
      overlap.axis === "crowd",
  );

  const invalid: IAutoMovieMotionHumanGroup.ICrowdResult =
    AutoMovieMotionHumanGroup.crowd({
      ...request,
      panic: { ...panic, friction: -1 },
    });
  TestValidator.predicate(
    "the negative coefficient identifies its authored axis",
    !invalid.success &&
      invalid.kind === "parameter" &&
      invalid.axis === "panic.friction",
  );
}
