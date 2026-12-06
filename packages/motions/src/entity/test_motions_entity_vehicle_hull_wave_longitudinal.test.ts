import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionVehicle,
  AutoMovieMotionWave,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";
import assert from "node:assert/strict";

import { qclose } from "../../../../test/src/features/internal/qclose";
import { vclose } from "../../../../test/src/features/internal/vclose";
import { vehicleEntities } from "../../../../test/src/support/motions/vehicleEntities";

/**
 * Fit a moving hull to the water at its bow and stern on the film clock.
 *
 * Scenarios:
 * 1. On a longitudinal wave the boat starts bow down, rises level between
 *    two equal supports, then pitches bow up as the wave overtakes it.
 * 2. Visiting the same frame out of order returns the same support pose, and
 *    finite reads outside the plan hold its first and final fitted pose.
 * 3. A hull with no supports is refused, and a nonfinite read throws.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the moving wave, pitch reversal, replay and support boundaries.
 * @evidence contracts/development/testing.md#behavioral-verification Passes the public ocean ground reader to the public vehicle drive and samples the placed hull root.
 * @evidence contracts/development/testing.md#independent-expectations Deep-water dispersion sets the encounter times. The mean of the analytic bow and stern heights and the direction joining them give the hull translation and pitch.
 */
export function test_motions_entity_vehicle_hull_wave_longitudinal(): void {
  const level: number = 2;
  const amplitude: number = 0.4;
  const wavelength: number = 12;
  const speed: number = 1;
  const halfHull: number = 1.5;
  const quarter: number = Math.PI / 4;
  const wavenumber: number = (2 * Math.PI) / wavelength;
  const frequency: number = Math.sqrt(9.80665 * wavenumber);
  const start: number = quarter / frequency;
  const encounterQuarter: number = quarter / (frequency - wavenumber * speed);
  const ocean = AutoMovieMotionWave.ocean({
    type: "gerstner",
    level,
    waves: [
      {
        amplitude,
        length: wavelength,
        steepness: 0,
        direction: { x: 0, y: 0, z: 1 },
        phase: 90,
      },
    ],
  });
  if (!ocean.success) throw new Error(ocean.fix);

  const { entity, vehicle } = vehicleEntities.boat();
  const trajectory = vehicleEntities.plan({
    time: start,
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "straight", length: 10 }],
    cruise: speed,
    startSpeed: speed,
    endSpeed: speed,
  });
  const surface = ocean.value.ground;
  const ride = AutoMovieMotionVehicle.drive({
    entity,
    vehicle,
    trajectory,
    surface,
  });
  if (!ride.success) throw new Error(ride.reason);

  for (const step of [2, 0, 1, 2]) {
    const second: number = start + step * encounterQuarter;
    const centre: number = speed * step * encounterQuarter;
    const phase: number = quarter * (1 - step);
    const bow: number = level + amplitude * Math.cos(phase + quarter);
    const stern: number = level + amplitude * Math.cos(phase - quarter);
    const rise: number = bow - stern;
    const span: number = 2 * halfHull;
    const pitchedSpan: number = Math.hypot(rise, span);
    const root: IAutoMovieRigidTransform = ride.plan.pose(second).root;
    const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      root.rotation,
      { x: 0, y: 0, z: 1 },
    );
    TestValidator.predicate(
      `hull centroid and fore-aft pitch at ${second} s`,
      vclose(root.position, { x: 0, y: (bow + stern) / 2, z: centre }, 1e-9) &&
        vclose(forward, { x: 0, y: rise / pitchedSpan, z: span / pitchedSpan }, 1e-9),
    );
  }

  const unsupported = AutoMovieMotionVehicle.drive({
    entity,
    vehicle: { ...vehicle, samples: [] },
    trajectory,
    surface,
  });
  TestValidator.predicate(
    "a hull without support points refuses the fit",
    !unsupported.success && unsupported.axis === "vehicle.samples",
  );
  assert.throws(() => ride.plan.pose(Infinity), RangeError);

  const endpointReads = [
    [ride.plan.start, ride.plan.start / 2],
    [ride.plan.end, ride.plan.end + start / 2],
  ] as const;
  const misses = endpointReads.flatMap(([boundary, outside]) => {
    const held: IAutoMovieRigidTransform = ride.plan.pose(boundary).root;
    const sampled: IAutoMovieRigidTransform = ride.plan.pose(outside).root;
    return vclose(sampled.position, held.position, 1e-9) &&
      qclose(sampled.rotation, held.rotation, 1e-9)
      ? []
      : [{ boundary, outside, held, sampled }];
  });
  assert.deepEqual(misses, [], "the hull holds both fitted endpoint poses");
}
