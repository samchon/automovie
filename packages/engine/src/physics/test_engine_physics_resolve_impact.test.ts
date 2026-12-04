import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMovieImpactBodyState,
  IAutoMovieVector3,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { PhysicalTolerance } from "../../../../test/src/features/internal/PhysicalTolerance";
import { throwsError } from "../../../../test/src/features/internal/predicates";

export function test_engine_physics_resolve_impact(): void {
  function v(x: number, y: number, z: number): IAutoMovieVector3 {
    return {
      x,
      y,
      z,
    };
  }
  const rest: IAutoMovieImpactBodyState = {
    mass: 1,
    velocity: v(0, 0, 0),
    restitution: 0.2,
    hardness: 0.5,
    penetrability: 0.1,
  };
  const moving: IAutoMovieImpactBodyState = { ...rest, velocity: v(0, 0, 10) };
  const normal: IAutoMovieVector3 = v(0, 0, 1);

  const impact = AutoMovieEnginePhysics.resolveImpact(moving, rest, normal);
  assert.deepEqual(impact.speed, 10, "closing speed");
  assert.deepEqual(impact.impulse.z, 5, "impulse");
  assert.deepEqual(impact.velocityA.z, 5, "velocity A");
  assert.deepEqual(impact.velocityB.z, 5, "velocity B");

  for (const mass of [0, -1]) {
    assert.ok(
      throwsError(() => AutoMovieEnginePhysics.resolveImpact({ ...moving, mass }, rest, normal)),
      `mass A ${mass}`,
    );
    assert.ok(
      throwsError(() => AutoMovieEnginePhysics.resolveImpact(moving, { ...rest, mass }, normal)),
      `mass B ${mass}`,
    );
  }
  assert.ok(
    throwsError(() => AutoMovieEnginePhysics.resolveImpact(moving, rest, v(0, 0, 0))),
    "zero normal",
  );
  const coefficients: ("restitution" | "hardness" | "penetrability")[] = [
    "restitution",
    "hardness",
    "penetrability",
  ];
  for (const field of coefficients)
    for (const value of [-0.1, 1.1]) {
      assert.ok(
        throwsError(() => AutoMovieEnginePhysics.resolveImpact({ ...moving, [field]: value }, rest, normal)),
        `A ${field} ${value}`,
      );
      assert.ok(
        throwsError(() => AutoMovieEnginePhysics.resolveImpact(moving, { ...rest, [field]: value }, normal)),
        `B ${field} ${value}`,
      );
    }

  // 5. The kinds.
  function near(a: number, b: number, bound: number): boolean {
    return Math.abs(a - b) <= bound;
  }
  const hard: IAutoMovieImpactBodyState = {
    ...rest,
    restitution: 0.9,
    hardness: 0.9,
  };
  const bounce = AutoMovieEnginePhysics.resolveImpact(
    { ...hard, velocity: v(0, 0, 10) },
    hard,
    normal,
  );
  assert.ok(
    bounce.kind === "bounce" &&
    near(bounce.velocityA.z, 0.95, 0.02) &&
    near(bounce.velocityB.z, 9.05, 0.02),
    "a bounce",
  );
  function arrow(speed: number): IAutoMovieImpactBodyState {
    return {
      ...rest,
      mass: 0.08,
      velocity: v(0, 0, speed),
      hardness: 0.9,
    };
  }
  function torso(penetrability: number): IAutoMovieImpactBodyState {
    return {
      ...rest,
      mass: 75,
      restitution: 0.1,
      hardness: 0.2,
      penetrability,
    };
  }
  const embed = AutoMovieEnginePhysics.resolveImpact(
    arrow(40),
    torso(0.7),
    normal,
  );
  assert.ok(
    embed.kind === "embed" &&
    embed.velocityA.z >= 0 &&
    embed.velocityA.z < 1 &&
    embed.velocityB.z > 0 &&
    embed.velocityB.z < 0.3,
    "an embed",
  );
  const through = AutoMovieEnginePhysics.resolveImpact(
    arrow(40),
    torso(0.9),
    normal,
  );
  assert.ok(through.kind === "through" && through.velocityA.z > 20, "through");
  assert.deepEqual(
    AutoMovieEnginePhysics.resolveImpact(arrow(10), torso(0.9), normal).kind,
    "embed",
    "a slower arrow embeds",
  );
  const apart = AutoMovieEnginePhysics.resolveImpact(
    { ...rest, velocity: v(0, 0, -5) },
    rest,
    normal,
  );
  assert.ok(
    apart.kind === "deflect" &&
    apart.impulse.z === 0 &&
    apart.velocityA.z === -5,
    "separating deflects",
  );
  const soft: IAutoMovieImpactBodyState = { ...rest, hardness: 0.3 };
  const scuff = AutoMovieEnginePhysics.resolveImpact(
    { ...soft, velocity: v(0, 0, 4) },
    { ...soft, penetrability: 0.2 },
    normal,
  );
  assert.ok(
    scuff.kind === "deflect" &&
    near(scuff.velocityA.z, 2, PhysicalTolerance.ACCUMULATED) &&
    near(scuff.velocityB.z, 2, PhysicalTolerance.ACCUMULATED),
    "a scuff deflects inelastically",
  );
}
