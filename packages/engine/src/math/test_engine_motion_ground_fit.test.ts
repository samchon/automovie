import {
  AutoMovieEngineMotionGroundFit,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionGround,
  IAutoMovieMotionGroundFit,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Fit a height plane and place ordered wheel patches against world ground.
 *
 * Scenarios:
 *
 * 1. A raised corner gives the least-squares plane of a square.
 * 2. Collinear patches fix only the slope along their line. Coincident plan
 *    positions give the mean height. Empty contacts refuse both operations.
 * 3. Nonuniform scale and an off-centre axle midpoint preserve the world
 *    plan position of the midpoint when the chassis inclines on a side slope.
 * 4. One raised wheel patch gives signed residuals in wheel order.
 * 5. The world frame aligns its up axis to a nonunit normal and keeps heading.
 * 6. The placement reader samples only the level contacts and keeps its live
 *    ground during a nested read with another field.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the plane ranks, signed wheel travel, scaled placement and heading.
 * @evidence contracts/development/testing.md#behavioral-verification Uses the public plane, full fit, placement and orientation with synthetic supports and counted height reads.
 * @evidence contracts/development/testing.md#independent-expectations The square uses orthogonal columns in the normal equations. The side slope uses the 3-4-5 triangle. Signed residuals use the closed-form fitted plane and placed wheel coordinates.
 */
export function test_engine_motion_ground_fit(): void {
  const wheels: readonly IAutoMovieVector3[] = [
    { x: -1, y: 0, z: -1 },
    { x: 1, y: 0, z: -1 },
    { x: -1, y: 0, z: 1 },
    { x: 1, y: 0, z: 1 },
  ];
  const raised: IAutoMovieMotionGround = {
    height: (x: number, z: number): number => (x > 0 && z > 0 ? 0.04 : 0),
  };
  const square: IAutoMovieMotionGroundFit.IPlane = value(
    AutoMovieEngineMotionGroundFit.plane(
      wheels.map((p) => ({ ...p, y: raised.height(p.x, p.z) })),
    ),
  );
  TestValidator.predicate(
    "the mean and both slopes are one quarter of the raised corner",
    vclose(square.point, { x: 0, y: 0.01, z: 0 }, 1e-15) &&
      nclose(square.slope.x, 0.01, 1e-15) &&
      nclose(square.slope.z, 0.01, 1e-15),
  );
  const diagonal: IAutoMovieMotionGroundFit.IPlane = value(
    AutoMovieEngineMotionGroundFit.plane([
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0.2, z: 1 },
      { x: 2, y: 0.4, z: 2 },
    ]),
  );
  TestValidator.predicate(
    "a diagonal supports a slope along its length and zero across it",
    nclose(diagonal.slope.x, 0.1, 1e-12) &&
      nclose(diagonal.slope.z, 0.1, 1e-12),
  );
  const vertical: IAutoMovieMotionGroundFit.IPlane = value(
    AutoMovieEngineMotionGroundFit.plane([
      { x: 1, y: 0.25, z: 2 },
      { x: 1, y: 0.75, z: 2 },
    ]),
  );
  TestValidator.predicate(
    "coincident plan positions give a level plane through the mean",
    vclose(vertical.point, { x: 1, y: 0.5, z: 2 }, 1e-15) &&
      vclose(vertical.normal, { x: 0, y: 1, z: 0 }, 1e-15),
  );
  for (const result of [
    AutoMovieEngineMotionGroundFit.plane([]),
    AutoMovieEngineMotionGroundFit.prepareFit({ contacts: [] })(
      placement(0, 0),
    ),
    AutoMovieEngineMotionGroundFit.preparePlacement({ contacts: [] })(
      placement(0, 0),
    ),
  ])
    TestValidator.equals(
      "empty support refuses the plane",
      result,
      { success: false, reason: "no support point carries the plane" },
    );

  const scaled: IAutoMovieTransform = {
    ...placement(1, 2),
    scale: { x: 2, y: 3, z: 4 },
  };
  const contacts: IAutoMovieVector3[] = wheels.map((wheel) => ({
    x: wheel.x + 1,
    y: -0.5,
    z: wheel.z,
  }));
  const fit = AutoMovieEngineMotionGroundFit.prepareFit({
    contacts,
    ground: { height: (x: number): number => 0.75 * x },
  });
  for (const x of [1, -3, 1]) {
    const result: IAutoMovieMotionGroundFit.IFit = value(
      fit({ ...scaled, translation: { ...scaled.translation, x } }),
    );
    // The scaled centroid (2, -1.5, 0) rotates to (2.5, 0, 0).
    TestValidator.predicate(
      `the wheel midpoint sits on the slope at world x = ${x + 2}`,
      vclose(
        result.plane.point,
        { x: x + 2, y: 0.75 * (x + 2), z: 2 },
        1e-12,
      ) &&
        vclose(
          result.placement.translation,
          { x: x - 0.5, y: 0.75 * (x + 2), z: 2 },
          1e-12,
        ) &&
        vclose(result.placement.scale, scaled.scale, 1e-12) &&
        result.residuals.every((r: number): boolean => nclose(r, 0, 1e-12)),
    );
  }
  const level: IAutoMovieMotionGroundFit.IFit = value(
    AutoMovieEngineMotionGroundFit.prepareFit({ contacts })(scaled),
  );
  TestValidator.predicate(
    "missing ground means y = 0",
    vclose(level.placement.translation, { x: 1, y: 1.5, z: 2 }, 1e-12),
  );
  const readPlacement = AutoMovieEngineMotionGroundFit.preparePlacement({
    contacts,
  });
  let heightReads: number = 0;
  const outer = value(
    readPlacement(scaled, {
      height: (): number => {
        if (++heightReads === 1) {
          const inner = value(
            readPlacement(scaled, { height: (): number => 7 }),
          );
          TestValidator.predicate(
            "the nested read uses its own live ground",
            vclose(inner.placement.translation, { x: 1, y: 8.5, z: 2 }, 1e-12),
          );
        }
        return 3;
      },
    }),
  );
  const replay = value(readPlacement(scaled));
  TestValidator.equals(
    "the placement reads each level contact once",
    heightReads,
    4,
  );
  TestValidator.predicate(
    "nested and live reads preserve the outer and default ground",
    vclose(outer.placement.translation, { x: 1, y: 4.5, z: 2 }, 1e-12) &&
      vclose(replay.placement.translation, { x: 1, y: 1.5, z: 2 }, 1e-12),
  );

  const bump: IAutoMovieMotionGroundFit.IFit = value(
    AutoMovieEngineMotionGroundFit.prepareFit({
      contacts: wheels,
      ground: raised,
    })(placement(0, 0)),
  );
  const normalLength: number = Math.hypot(0.01, 1, 0.01);
  const forwardLength: number = Math.hypot(0.01, 1);
  TestValidator.predicate(
    "residuals are signed ground-minus-wheel heights in wheel order",
    wheels.every(({ x, z }, i): boolean => {
      // At zero heading, up is (-.01, 1, -.01) / |n|, forward is
      // (0, .01, 1) / |f|, and the left axis is their cross product.
      const placedY: number =
        0.01 +
        (0.01 * x) / (normalLength * forwardLength) +
        (0.01 * z) / forwardLength;
      return nclose(bump.residuals[i]!, raised.height(x, z) - placedY, 1e-12);
    }),
  );
  const rotation = AutoMovieEngineMotionGroundFit.orientation(30, {
    x: -3,
    y: 4,
    z: 0,
  });
  const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    {
      x: 0,
      y: 1,
      z: 0,
    },
  );
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    { x: 0, y: 0, z: 1 },
  );
  TestValidator.predicate(
    "the normal and forward projection give the world up and heading",
    vclose(up, { x: -0.6, y: 0.8, z: 0 }, 1e-12) &&
      nclose(Math.atan2(forward.x, forward.z), Math.PI / 6, 1e-12),
  );
  TestValidator.error("a horizontal normal has no upward component", () =>
    AutoMovieEngineMotionGroundFit.orientation(30, { x: 1, y: 0, z: 0 }),
  );
}

/** A level placement whose height the fit replaces. */
function placement(x: number, z: number): IAutoMovieTransform {
  return {
    translation: { x, y: 7, z },
    rotation: AutoMovieEngineQuaternion.identity(),
    scale: { x: 1, y: 1, z: 1 },
  };
}

/** Unwrap a successful ground fit. */
function value<Value>(
  result:
    | IAutoMovieMotionGroundFit.ISuccess<Value>
    | IAutoMovieMotionGroundFit.IFailure,
): Value {
  if (!result.success) throw new Error(result.reason);
  return result.value;
}
