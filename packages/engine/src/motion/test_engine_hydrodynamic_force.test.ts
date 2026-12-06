import { AutoMovieEngineMotionHydrodynamics } from "@automovie/engine";
import type {
  IAutoMoviePhysicalSegment,
  IAutoMovieResolveHydrodynamicForce,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Pin buoyancy and drag of the equivalent sphere and its collider volume.
 *
 * Scenarios:
 * 1. At a 2 m plane, dry, quarter-depth, half-depth and fully wet readings
 *    agree with the unit sphere's cap volumes.
 * 2. Drag opposes motion and scales with immersion and squared speed.
 * 3. The default density and gravity set the fully submerged buoyant force.
 * 4. Primitive colliders and a tetrahedral hull contribute additive volumes.
 * 5. Nonpositive volume or density fails at preparation.
 * 6. Finite buoyancy survives intermediate overflow and underflow, including
 *    when a half-submerged reading brings the force into range.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Calls the prepared force with live centres and velocities, sums public collider volumes, and checks invalid preparation inputs.
 * @evidence contracts/development/testing.md#independent-expectations Uses the cap fractions 5/32 and 1/2, water weight at ordinary and extreme scales, quadratic drag, elementary solid volumes and the tetrahedron determinant.
 * @evidence contracts/development/common.md#meaningful-documentation Distinguishes displaced volume, buoyancy, relative-velocity drag and collision geometry.
 */
export function test_engine_hydrodynamic_force(): void {
  const volume: number = (4 * Math.PI) / 3;
  const read = AutoMovieEngineMotionHydrodynamics.prepareResolve({
    volume,
    surface: 2,
    density: 2,
    gravity: 10,
  });
  const wet: IAutoMovieResolveHydrodynamicForce.IForce = read({
    centre: { x: 0, y: 1, z: 0 },
    velocity: { x: 0.6, y: 0, z: 0.8 },
  });
  const fast: IAutoMovieResolveHydrodynamicForce.IForce = read({
    centre: { x: 0, y: 2, z: 0 },
    velocity: { x: 1.2, y: 0, z: 1.6 },
  });
  const dry: IAutoMovieResolveHydrodynamicForce.IForce = read({
    centre: { x: 0, y: 3, z: 0 },
    velocity: { x: 0.6, y: 0, z: 0.8 },
  });
  const cap: IAutoMovieResolveHydrodynamicForce.IForce = read({
    centre: { x: 0, y: 2.5, z: 0 },
    velocity: { x: 0, y: 0, z: 0 },
  });
  const drag: number = 0.47 * Math.PI;
  const tolerance: number = 1e-10;
  TestValidator.predicate(
    "dry sphere at contact",
    () =>
      nclose(dry.submerged, 0, tolerance) &&
      nclose(dry.buoyancy.y, 0, tolerance) &&
      vclose(dry.drag, { x: 0, y: 0, z: 0 }, tolerance),
  );
  TestValidator.predicate(
    "quarter-depth spherical cap at rest",
    () =>
      nclose(cap.submerged, (5 / 32) * volume, tolerance) &&
      nclose(cap.buoyancy.y, (25 / 8) * volume, tolerance) &&
      vclose(cap.drag, { x: 0, y: 0, z: 0 }, tolerance),
  );
  TestValidator.predicate(
    "fully wet sphere and opposing drag",
    () =>
      nclose(wet.submerged, volume, tolerance) &&
      vclose(wet.buoyancy, { x: 0, y: 20 * volume, z: 0 }, tolerance) &&
      vclose(wet.drag, { x: -0.6 * drag, y: 0, z: -0.8 * drag }, tolerance),
  );
  TestValidator.predicate(
    "half wet at twice the speed",
    () =>
      nclose(fast.submerged, volume / 2, tolerance) &&
      vclose(fast.drag, { x: -1.2 * drag, y: 0, z: -1.6 * drag }, tolerance),
  );
  const defaults = AutoMovieEngineMotionHydrodynamics.prepareResolve({
    volume,
    surface: 0,
  });
  TestValidator.predicate("default fresh water and standard gravity", () =>
    nclose(
      defaults({
        centre: { x: 0, y: -2, z: 0 },
        velocity: { x: 0, y: 0, z: 0 },
      }).buoyancy.y,
      volume * 9806.65,
      tolerance,
    ),
  );
  for (const { name, volume, density, gravity, y, expected } of [
    {
      name: "a finite full force with an overflowing displaced mass",
      volume: 1e155,
      density: 2e153,
      gravity: 0.5,
      y: -1e52,
      expected: 1e308,
    },
    {
      name: "a finite half force with an overflowing full force",
      volume: 1e155,
      density: 2e153,
      gravity: 1,
      y: 0,
      expected: 1e308,
    },
    {
      name: "a finite force with an underflowing displaced mass",
      volume: 1e-200,
      density: 1e-200,
      gravity: -1e300,
      y: -1,
      expected: -1e-100,
    },
    {
      name: "a subnormal half force rounds after immersion",
      volume: 2 ** -470,
      density: 2 ** -600,
      gravity: 11 / 64,
      y: 0,
      // Half of the full force is 11/8 times the least positive number.
      expected: Number.MIN_VALUE,
    },
    {
      name: "maximum volume and subnormal gravity stay admissible",
      volume: Number.MAX_VALUE,
      density: 2,
      gravity: Number.MIN_VALUE,
      y: -1e103,
      expected: 2 ** -49 - 2 ** -102,
    },
    {
      name: "zero gravity with an overflowing displaced mass",
      volume: 1e155,
      density: 2e153,
      gravity: 0,
      y: -1e52,
      expected: 0,
    },
  ]) {
    const sample = AutoMovieEngineMotionHydrodynamics.prepareResolve({
      volume,
      density,
      gravity,
      surface: 0,
    });
    TestValidator.predicate(name, () => {
      const force: number = sample({
        centre: { x: 0, y, z: 0 },
        velocity: { x: 0, y: 0, z: 0 },
      }).buoyancy.y;
      return expected === 0
        ? nclose(force, 0, 0)
        : nclose(force / expected, 1, tolerance);
    });
  }
  const transform: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const segment: IAutoMoviePhysicalSegment = {
    bone: "hips",
    neutral: transform,
    mass: 1,
    centerOfMass: transform.position,
    inertia: { x: 1, y: 1, z: 1 },
    inertiaRotation: transform.rotation,
    shapes: [
      { kind: "sphere", id: "s", material: "m", transform, radius: 1 },
      {
        kind: "capsule",
        id: "c",
        material: "m",
        transform,
        radius: 1,
        halfLength: 1,
      },
      {
        kind: "box",
        id: "b",
        material: "m",
        transform,
        halfExtents: { x: 1, y: 2, z: 3 },
      },
      {
        kind: "hull",
        id: "h",
        material: "m",
        transform,
        points: [
          { x: 0, y: 0, z: 0 },
          { x: 1, y: 0, z: 0 },
          { x: 0, y: 1, z: 0 },
          { x: 0, y: 0, z: 1 },
        ],
      },
    ],
  };
  TestValidator.predicate("segment volume", () =>
    nclose(
      AutoMovieEngineMotionHydrodynamics.volume(segment),
      (14 * Math.PI) / 3 + 48 + 1 / 6,
      tolerance,
    ),
  );
  for (const value of [0, -1]) {
    TestValidator.error(`invalid volume ${value}`, () =>
      AutoMovieEngineMotionHydrodynamics.prepareResolve({
        volume: value,
        surface: 0,
      }),
    );
    TestValidator.error(`invalid density ${value}`, () =>
      AutoMovieEngineMotionHydrodynamics.prepareResolve({
        volume,
        surface: 0,
        density: value,
      }),
    );
  }
}
