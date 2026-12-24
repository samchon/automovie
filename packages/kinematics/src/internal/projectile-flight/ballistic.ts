import {
  AutoMovieGeometryGravity,
  AutoMovieGeometryMath as Math3,
} from "@automovie/geometry";
import type { IAutoMovieCompilerMotion as Motion } from "@automovie/interface";
import { AutoMoviePhysicsPhysicalAirOperations as Air } from "@automovie/physics";

import { constraintResult } from "../rig/constraintResult";

/** Bind the same gravity to the launch and its drag-free endpoint. */
export const ballistic: Motion["physics"]["ballistic"] = (input) => constraintResult("$input", () => {
  const launch = "to" in input ? Air.solveBallFlight(input.from, input.to, input.speed, input.constraint) : input;
  if (!launch || launch.time <= 0)
    throw new RangeError("Supply a reachable launch target or a positive finite flight time.");
  const { time, velocity } = launch;
  const position = Air.prepareProjectile({ origin: input.from, velocity, gravity: AutoMovieGeometryGravity.down() })(time).position;
  // Detect overflow in own projected endpoint coordinates.
  if (
    Math3.overflowsBinary64(position.x) || Math3.overflowsBinary64(position.y) || Math3.overflowsBinary64(position.z)
  )
    throw new RangeError("The ballistic endpoint must have finite world coordinates.");
  return { time, velocity: { ...velocity }, position };
});
