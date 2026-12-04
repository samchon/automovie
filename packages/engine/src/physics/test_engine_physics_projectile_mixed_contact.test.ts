import {
  AutoMovieEnginePhysicalProjectile,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieHit,
  IAutoMovieProjectile,
  IAutoMovieProjectileFirstContact,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { PhysicalTolerance } from "../../../../test/src/features/internal/PhysicalTolerance";
import { nclose } from "../../../../test/src/features/internal/nclose";
import { vclose } from "../../../../test/src/features/internal/vclose";

/**
 * Preserve mixed projectile contact ordering and read only needed kinematics.
 *
 * Scenarios:
 *
 * 1. An opaque translating sphere meets the ball before, at, or after the
 *    fixed plane. At the exact shared grid key the input order breaks ties.
 * 2. A deeper initial overlap wins across the two collider kinds. Continuing
 *    away from a resolved plane still detects the independent return root.
 * 3. The speed and step readers use the endpoint speeds and the tail's spin
 *    bound without asking for projectile positions.
 */
export function test_engine_physics_projectile_mixed_contact(): void {
  const projectile: IAutoMovieProjectile = {
    origin: { x: 0, y: 1 + RADIUS, z: 0 },
    velocity: { x: 0, y: -1, z: 0 },
    gravity: ZERO,
    attitude: { kind: "velocity" },
  };
  const ground: IAutoMovieProjectileFirstContact.ICollider =
    AutoMovieEnginePhysicalProjectile.planeCollider("ground", ZERO, UP);
  for (const want of [0.75, 1, 1.25]) {
    const hand: IAutoMovieProjectileFirstContact.ICollider = handAt(
      (t: number): IAutoMovieVector3 => ({
        x: 2 * RADIUS + want - t,
        y: projectile.origin.y - t,
        z: 0,
      }),
    );
    const hit: IAutoMovieHit | null = query(projectile, [ground, hand]);
    const handFirst: boolean = want < 1;
    assert.ok(
      matches(hit, handFirst ? "hand" : "ground", Math.min(1, want), handFirst ? { x: RADIUS, y: projectile.origin.y - want, z: 0 } : ZERO, handFirst ? { x: -1, y: 0, z: 0 } : UP),
      `the mixed sweep keeps the expected first surface for ${want} s`,
    );
    if (want === 1)
      assert.ok(
        matches(query(projectile, [hand, ground]), "hand", 1, { x: RADIUS, y: RADIUS, z: 0 }, { x: -1, y: 0, z: 0 }),
        "the same grid tie belongs to the hand when it is listed first",
      );
  }

  const initial: IAutoMovieProjectile = {
    ...projectile,
    origin: { x: 0, y: RADIUS / 2, z: 0 },
  };
  const near: IAutoMovieProjectileFirstContact.ICollider = handAt(
    (t: number): IAutoMovieVector3 => ({
      x: RADIUS,
      y: initial.origin.y - t,
      z: 0,
    }),
  );
  assert.deepEqual(
    query(initial, [ground, near])?.collider,
    "hand",
    "the deeper initial contact wins even when listed after the fixed plane",
  );

  const returning: IAutoMovieProjectile = {
    origin: { x: 0, y: RADIUS, z: 0 },
    velocity: UP,
    gravity: { x: 0, y: -2, z: 0 },
  };
  const clear: IAutoMovieProjectileFirstContact.ICollider = handAt(
    (t: number): IAutoMovieVector3 => ({
      x: 0.5,
      y: RADIUS + t - t * t,
      z: 0,
    }),
  );
  assert.ok(
    matches(query(returning, [clear, ground], "ground"), "ground", 1, ZERO, UP),
    "an opaque pair does not suppress the resolved plane's later return",
  );

  let positionReads: number = 0;
  const spinning: IAutoMovieProjectile = {
    get origin(): IAutoMovieVector3 {
      ++positionReads;
      return ZERO;
    },
    velocity: { x: 3, y: 4, z: 0 },
    gravity: { x: 0, y: -4, z: 0 },
    attitude: { kind: "spin", rate: 180, axis: UP },
  };
  const options: IAutoMovieProjectileFirstContact.IOptions = {
    radius: RADIUS,
    thickness: 0.25,
    tail: { x: 0, y: 0, z: 2 },
  };
  const span: IAutoMovieProjectileFirstContact.ISpan = { start: 0, end: 2 };
  const speed: number = AutoMovieEnginePhysicalProjectile.prepareContactSpeed(
    spinning,
    options,
  )(span);
  const step: number = AutoMovieEnginePhysicalProjectile.prepareContactStep(
    spinning,
    options,
  )(span);
  const expected: number = 5 + 2 * Math.PI;
  assert.ok(
    nclose(speed, expected, PhysicalTolerance.ROUNDING) &&
    nclose(step, options.thickness / expected, PhysicalTolerance.ROUNDING),
    "endpoint velocity and spin give the same speed and contact step",
  );
  assert.deepEqual(positionReads, 0, "speed and step leave the position unread");
}

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const RADIUS: number = 0.125;

/** Measure a sphere whose motion is opaque to the sweep. */
function handAt(
  position: (seconds: number) => IAutoMovieVector3,
): IAutoMovieProjectileFirstContact.ICollider {
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
  return AutoMovieEnginePhysicalProjectile.shapeCollider(
    "hand",
    {
      kind: "sphere",
      id: "hand-sphere",
      material: "fixture",
      radius: RADIUS,
      transform: { position: ZERO, rotation },
    },
    {
      type: "sampled",
      at: (t: number): IAutoMovieRigidTransform => ({
        position: position(t),
        rotation,
      }),
    },
  );
}

/** Use the same non-retimed grid for each mixed case. */
function query(
  projectile: IAutoMovieProjectile,
  colliders: readonly IAutoMovieProjectileFirstContact.ICollider[],
  departing?: string,
): IAutoMovieHit | null {
  return AutoMovieEnginePhysicalProjectile.firstContactFlight(
    projectile,
    colliders,
    { start: 0, end: 1.5 },
    {
      radius: RADIUS,
      thickness: 0.25,
      ...(departing === undefined ? {} : { departing }),
    },
  ).hit;
}

/** Compare the surface witness and launch-relative time to closed form. */
function matches(
  hit: IAutoMovieHit | null,
  id: string,
  time: number,
  point: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): boolean {
  return (
    hit !== null &&
    hit.collider === id &&
    nclose(hit.time, time, PhysicalTolerance.CONTACT_TIME) &&
    vclose(hit.point, point, PhysicalTolerance.ROUNDING) &&
    hit.normal !== undefined &&
    vclose(hit.normal, normal, PhysicalTolerance.ROUNDING)
  );
}
