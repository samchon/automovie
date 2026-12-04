import { AutoMovieEnginePhysicalProjectile as Projectile } from "@automovie/engine";
import type { IAutoMovieProjectile, IAutoMovieSphere, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, it } from "../../../../tooling/test-runner/src/support/unit";

const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

describe("segmentSphere", () => {
  const centre = { x: 5, y: 0, z: 0 };
  const end = { x: 10, y: 0, z: 0 };

  it("finds the entry fraction and includes a tangent touch", () => {
    assert.equal(Projectile.segmentSphere(origin, end, centre, 1), 0.4);
    assert.equal(Projectile.segmentSphere(origin, end, { ...centre, y: 1 }, 1), 0.5);
  });

  it("distinguishes misses, an inside start, and point membership", () => {
    assert.equal(Projectile.segmentSphere(origin, end, { ...centre, y: 5 }, 1), null);
    assert.equal(Projectile.segmentSphere(origin, { ...centre, x: 1 }, centre, 1), null);
    assert.equal(Projectile.segmentSphere(centre, end, centre, 1), 0);
    assert.equal(Projectile.segmentSphere(centre, centre, centre, 1), 0);
    assert.equal(Projectile.segmentSphere(origin, origin, centre, 1), null);
  });

  it("refuses a nonpositive radius", () => {
    for (const radius of [0, -1])
      assert.throws(
        () => Projectile.segmentSphere(origin, end, centre, radius),
        /radius must be > 0/,
      );
  });
});

describe("sphereHit", () => {
  const flight: IAutoMovieProjectile = {
    origin,
    velocity: { x: 10, y: 5, z: 0 },
    gravity: { x: 0, y: -10, z: 0 },
  };
  const sphere: IAutoMovieSphere = { center: { x: 10, y: 0, z: 0 }, radius: 1 };

  it("selects the ascending-time entry into a sphere along an arc", () => {
    // At t = 0.9 the distance exceeds 1 m, and at 0.92 it is below 1 m.
    const hit = Projectile.sphereHit(flight, sphere, 2);
    assert.ok(hit);
    assert.ok(hit.time > 0.9 && hit.time < 0.92);
    const radius = Math.hypot(hit.point.x - 10, hit.point.y);
    assert.ok(Math.abs(radius - 1) <= 1e-12);
    assert.equal(Projectile.sphereHit(flight, sphere, 0.9), null);
    assert.equal(
      Projectile.sphereHit(flight, { ...sphere, center: { x: 0, y: 50, z: 0 } }, 2),
      null,
    );
  });

  it("refuses a nonpositive horizon, empty sample count, and invalid radius", () => {
    assert.throws(() => Projectile.sphereHit(flight, sphere, 0, 10), /tMax must be > 0/);
    assert.throws(() => Projectile.sphereHit(flight, sphere, 1, 0), /steps must be >= 1/);
    assert.throws(
      () => Projectile.sphereHit(flight, { ...sphere, radius: -1 }, 1, 10),
      /radius must be > 0/,
    );
  });
});
