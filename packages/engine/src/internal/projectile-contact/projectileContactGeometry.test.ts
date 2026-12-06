import type { IAutoMovieProjectile, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { admitProjectileShapePose } from "./admitProjectileShapePose";
import { prepareProjectileRoundContact } from "./prepareProjectileRoundContact";

describe("projectile contact geometry", () => {
  it("keeps an exact closed endpoint for two spheres and proves a separated path", () => {
    const flight: IAutoMovieProjectile = {
      origin: { x: -2, y: 0, z: 0 },
      velocity: { x: 1, y: 0, z: 0 },
      gravity: ZERO,
    };
    const contact = prepareProjectileRoundContact(flight, { start: 0.5, end: 1 }, 0.5, undefined);
    assert.equal(contact({ a: ZERO, b: ZERO, radius: 0.5 }), 1);

    const away: IAutoMovieVector3 = { x: 0, y: 3, z: 0 };
    assert.equal(contact({ a: away, b: away, radius: 0.5 }), Infinity);
  });

  it("borrows the admitted pose position and rejects a materially nonunit rotation", () => {
    const position: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };
    const pose = admitProjectileShapePose({
      position,
      rotation: { x: 0, y: 0, z: 0, w: 1 + 1e-9 },
    });
    assert.equal(pose.position, position);
    assert.deepEqual(pose.rotation, { x: 0, y: 0, z: 0, w: 1 });
    assert.throws(
      () => admitProjectileShapePose({ position, rotation: { x: 0, y: 0, z: 0, w: 2 } }),
      { message: "Projectile shape departure needs a unit pose rotation." },
    );
  });
});

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
