import {
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalSegment,
  IAutoMovieRigidTransform,
  IAutoMovieSolvePhysicalArticulationTargets,
  IAutoMoviePhysicalProfile as P,
  IAutoMovieVector3 as V,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { PhysicalFixtures } from "../../../../tooling/test-runner/src/support/engine/PhysicalFixtures";
import { PhysicalTolerance } from "../../../../tooling/test-runner/src/support/engine/PhysicalTolerance";

/**
 * A small geometric lever must continue improving until residual tolerance,
 * independently of the size of one improvement.
 *
 * Scenarios:
 *
 * 1. A quarter-millimetre hinge endpoint reaches its admissible target within 0.1
 *    mm.
 * 2. The original goals, fixed pivot and locked rotation axes remain unchanged.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Explains convergence at a small physical scale and preservation of authored goals, fixed anchor and locked axes.
 * @evidence contracts/development/testing.md#behavioral-verification Fits a hinge with a quarter-millimetre endpoint and checks both the resulting residual and original goal data.
 * @evidence contracts/development/testing.md#independent-expectations The independently reachable target has a 0.1 mm tolerance. A solver stopping merely because each improvement is small leaves an observable residual above that threshold.
 */
export function test_engine_physics_solve_physical_articulation_targets(): void {
  const sphere: P = PhysicalFixtures.sphere();
  const segment: IAutoMoviePhysicalSegment = sphere.segments[0]!;
  const profile: P = {
    id: "small-lever",
    mass: 2,
    centerOfMass: { x: 0, y: 1, z: 0 },
    provenance:
      "Two equal rigid bodies joined at their common origin; an observed local point is 0.25 mm from the hinge.",
    materials: sphere.materials,
    segments: [
      { ...structuredClone(segment), bone: "root" },
      { ...structuredClone(segment), bone: "child" },
    ],
    joints: [
      {
        id: "hinge",
        parent: "root",
        child: "child",
        parentFrame: {
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
        childFrame: {
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
        axes: [
          {
            axis: "z",
            channel: "hinge.angle",
            minimum: -Math.PI / 2,
            maximum: Math.PI / 2,
            stiffness: 1,
            damping: 1,
            maximumTorque: 1,
          },
        ],
      },
    ],
  };
  const solve = AutoMovieEnginePhysics.prepareSolvePhysicalArticulationTargets({
    profile,
    bones: ["child"],
  });
  const targets: Record<string, IAutoMovieRigidTransform> = Object.fromEntries(
    profile.segments.map(
      (item: IAutoMoviePhysicalSegment): [string, IAutoMovieRigidTransform] => [
        item.bone,
        structuredClone(item.neutral),
      ],
    ),
  );
  const initial: string = JSON.stringify(targets);
  const point: V = { x: 0.00025, y: 0, z: 0 };
  const supportPoint = AutoMovieEnginePhysics.preparePhysicalSupportPoint(
    point,
  );
  const goal: V = {
    x: point.x * Math.cos(0.8),
    y: 1 + point.x * Math.sin(0.8),
    z: 0,
  };
  const result: IAutoMovieSolvePhysicalArticulationTargets.IResult = solve({
    targets,
    iterations: 64,
    tolerance: 0.0001,
    measure: (
      poses: Readonly<Record<string, IAutoMovieRigidTransform>>,
    ): number[] => {
      const difference: V = AutoMovieEngineVector3.subtract(
        supportPoint(poses.child!),
        goal,
      );
      return [difference.x, difference.y, difference.z];
    },
  });
  TestValidator.predicate(
    "actual residual reaches declared tolerance",
    AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(
        supportPoint(result.targets.child!),
        goal,
      ),
    ) <= 0.0001 && result.residual <= 0.0001,
  );
  TestValidator.equals(
    "borrowed goals stay intact",
    JSON.stringify(targets),
    initial,
  );
  TestValidator.predicate(
    "fixed pivot and locked axes stay intact",
    AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(
        result.targets.root!.position,
        result.targets.child!.position,
      ),
    ) < PhysicalTolerance.ROUNDING &&
      Math.abs(result.targets.child!.rotation.x) < PhysicalTolerance.ROUNDING &&
      Math.abs(result.targets.child!.rotation.y) < PhysicalTolerance.ROUNDING,
  );
}
