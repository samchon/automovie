import type {
  IAutoMovieHit,
  IAutoMovieProjectile,
  IAutoMovieProjectileFirstContact,
  IAutoMovieVector3,
} from "@automovie/interface";

import { PhysicalTolerance } from "../../../../test/src/features/internal/PhysicalTolerance";
import { nclose } from "../../../../test/src/features/internal/nclose";
import { vclose } from "../../../../test/src/features/internal/vclose";
import { assert, describe, test } from "../../../../test/src/support/unit";
import { AutoMovieEnginePhysicalProjectile as Projectile } from "../index";

const gravity = 9.80665;
const projectile: IAutoMovieProjectile = {
  origin: { x: 0.3, y: 1.25, z: -0.2 },
  velocity: { x: 0, y: 0, z: 0 },
  gravity: { x: 0, y: -gravity, z: 0 },
};
const upward = { x: 0, y: 1, z: 0 };
const span = { start: 0, end: 2 };

describe("AutoMovieEnginePhysicalProjectile.firstContact", () => {
  test("finds the exact floor contact even with a coarse search thickness", () => {
    const floor = Projectile.planeCollider("floor", { x: 0, y: 0, z: 0 }, upward);
    // The sphere drops 1.2 meters before the floor meets its radius.
    const expected = Math.sqrt(2.4 / gravity);
    for (const thickness of [0.01, 5]) {
      const first = Projectile.firstContact(projectile, [floor], span, {
        radius: 0.05,
        thickness,
      });
      assert.ok(first);
      assert.equal(first.collider, "floor");
      assert.ok(nclose(first.time, expected, 1e-12));
      assert.ok(nclose(first.point.x, 0.3, 1e-12));
      assert.ok(nclose(first.point.y, 0, 1e-12));
      assert.equal(first.normal?.y, 1);
    }
  });

  test("owns an initial contact and leaves the opposite plane untouched", () => {
    const props = { radius: 0.05, thickness: 0.01 };
    const ceiling = Projectile.planeCollider(
      "ceiling",
      { x: 0, y: 3, z: 0 },
      { x: 0, y: -1, z: 0 },
    );
    const resting = Projectile.planeCollider(
      "resting",
      { x: 0, y: 1.25, z: 0 },
      upward,
    );
    assert.equal(
      Projectile.firstContact(projectile, [ceiling], span, props),
      null,
    );
    assert.equal(
      Projectile.firstContact(projectile, [resting], span, props)?.time,
      0,
    );
  });
});

const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const radius = 0.125;
const ground = Projectile.planeCollider("ground", zero, upward);

describe("AutoMovieEnginePhysicalProjectile.firstContactFlight", () => {
  test("orders a fixed plane and an opaque moving sphere by contact time then input order", () => {
    const drop: IAutoMovieProjectile = {
      origin: { x: 0, y: 1 + radius, z: 0 },
      velocity: { x: 0, y: -1, z: 0 },
      gravity: zero,
      attitude: { kind: "velocity" },
    };
    const side = { x: -1, y: 0, z: 0 };
    for (const time of [0.75, 1, 1.25]) {
      const sphere = movingSphere((t) => ({
        x: 2 * radius + time - t,
        y: drop.origin.y - t,
        z: 0,
      }));
      const hit = contact(drop, [ground, sphere]);
      if (time < 1)
        witness(hit, "sphere", time, { x: radius, y: drop.origin.y - time, z: 0 }, side);
      else witness(hit, "ground", 1, zero, upward);
      if (time === 1)
        witness(contact(drop, [sphere, ground]), "sphere", 1, { x: radius, y: radius, z: 0 }, side);
    }
  });

  test("prefers the deeper initial overlap and preserves a departing plane's later return", () => {
    const drop: IAutoMovieProjectile = {
      origin: { x: 0, y: radius / 2, z: 0 },
      velocity: { x: 0, y: -1, z: 0 },
      gravity: zero,
      attitude: { kind: "velocity" },
    };
    const close = movingSphere((t) => ({ x: radius, y: radius / 2 - t, z: 0 }));
    assert.equal(contact(drop, [ground, close])?.collider, "sphere");

    const rebound: IAutoMovieProjectile = {
      origin: { x: 0, y: radius, z: 0 },
      velocity: upward,
      gravity: { x: 0, y: -2, z: 0 },
    };
    const clear = movingSphere((t) => ({ x: 0.5, y: radius + t - t * t, z: 0 }));
    witness(contact(rebound, [clear, ground], "ground"), "ground", 1, zero, upward);
  });
});

describe("AutoMovieEnginePhysicalProjectile contact bounds", () => {
  test("combines endpoint speed and tail spin without reading position", () => {
    let positionReads = 0;
    const spinning: IAutoMovieProjectile = {
      get origin(): IAutoMovieVector3 {
        ++positionReads;
        return zero;
      },
      velocity: { x: 3, y: 4, z: 0 },
      gravity: { x: 0, y: -4, z: 0 },
      attitude: { kind: "spin", rate: 180, axis: upward },
    };
    const options = { radius, thickness: 0.25, tail: { x: 0, y: 0, z: 2 } };
    // Both endpoint speeds are five and the two-meter tail turns at π rad/s.
    const expected = 5 + 2 * Math.PI;
    assert.ok(
      nclose(
        Projectile.prepareContactSpeed(spinning, options)(span),
        expected,
        PhysicalTolerance.ROUNDING,
      ),
    );
    assert.ok(
      nclose(
        Projectile.prepareContactStep(spinning, options)(span),
        options.thickness / expected,
        PhysicalTolerance.ROUNDING,
      ),
    );
    assert.equal(positionReads, 0);
  });
});

function movingSphere(
  position: (seconds: number) => IAutoMovieVector3,
): IAutoMovieProjectileFirstContact.ICollider {
  const rotation = { ...zero, w: 1 };
  return Projectile.shapeCollider(
    "sphere",
    {
      kind: "sphere",
      id: "moving-sphere",
      material: "fixture",
      radius,
      transform: { position: zero, rotation },
    },
    {
      type: "sampled",
      at: (time) => ({ position: position(time), rotation }),
    },
  );
}

function contact(
  flight: IAutoMovieProjectile,
  colliders: readonly IAutoMovieProjectileFirstContact.ICollider[],
  departing?: string,
): IAutoMovieHit | null {
  return Projectile.firstContactFlight(
    flight,
    colliders,
    { start: 0, end: 1.5 },
    { radius, thickness: 0.25, ...(departing === undefined ? {} : { departing }) },
  ).hit;
}

function witness(
  hit: IAutoMovieHit | null,
  collider: string,
  time: number,
  point: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): void {
  assert.ok(hit);
  assert.equal(hit.collider, collider);
  assert.ok(nclose(hit.time, time, PhysicalTolerance.CONTACT_TIME));
  assert.ok(vclose(hit.point, point, PhysicalTolerance.ROUNDING));
  assert.ok(hit.normal);
  assert.ok(vclose(hit.normal, normal, PhysicalTolerance.ROUNDING));
}
