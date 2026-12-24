import { nclose } from "@automovie/config";
import type { IAutoMovieEffectParticle, IAutoMovieResolvedCamera } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareParticleTransmittance } from "./prepareParticleTransmittance";

const CAMERA: IAutoMovieResolvedCamera = {
  position: { x: 0, y: 0, z: 10 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

function particle(
  x: number,
  z: number,
  extra: Partial<IAutoMovieEffectParticle> = {},
): IAutoMovieEffectParticle {
  return {
    index: 0,
    position: { x, y: 0, z },
    size: 1,
    opacity: 0.5,
    ageRatio: 0.5,
    velocity: { x: 0, y: 0, z: 0 },
    ...extra,
  };
}

function passed(...particles: IAutoMovieEffectParticle[]): number {
  return prepareParticleTransmittance(CAMERA, particles)({ x: 0, y: 0, z: 0 });
}

describe("prepareParticleTransmittance", (): void => {
  /**
   * The camera stands ten metres from the point and looks at it. Every expected
   * share is a product of `1 - opacity` by hand.
   *
   * Scenarios:
   *
   * 1. Nothing between them passes everything; one particle of half opacity
   *    passes a half and two of them a quarter, in either order.
   * 2. A particle behind the point, behind the camera or beside the line takes
   *    nothing.
   * 3. Half way through its soft rim a particle covers half as much.
   * 4. A settled particle that lies level with the line of sight takes nothing,
   *    and one that faces it takes as much as an airborne one.
   */
  test("the light that passes is the product over the particles a sight line crosses", (): void => {
    assert.equal(passed(), 1);
    assert.ok(nclose(passed(particle(0, 5)), 0.5, 1e-12));
    assert.ok(
      nclose(passed(particle(0, 5), particle(0, 2, { opacity: 0.2 })), 0.4, 1e-12),
    );
    assert.ok(
      nclose(passed(particle(0, 2, { opacity: 0.2 }), particle(0, 5)), 0.4, 1e-12),
    );
    assert.equal(passed(particle(0, -1), particle(0, 11), particle(0.6, 5)), 1);
    assert.ok(nclose(passed(particle(0.39, 5)), 0.75, 1e-12));
    assert.equal(passed(particle(0, 5, { rotation: { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 } })), 1);
    assert.ok(
      nclose(passed(particle(0, 5, { rotation: { x: 0, y: 0, z: 0, w: 1 } })), 0.5, 1e-12),
    );
  });

  test("a streak covers along its way", (): void => {
    const profile = [{ radius: 0.5, cover: 1 }];
    // One metre wide and three long, across the picture and then up it.
    for (const [velocity, expected] of [[{ x: 20, y: 0, z: 0 }, 0.5], [{ x: 0, y: 20, z: 0 }, 1]] as const)
      assert.ok(nclose(
        prepareParticleTransmittance(CAMERA, [particle(1, 5, { velocity })], profile, { type: "flight", stretch: 0.1 })({ x: 0, y: 0, z: 0 }),
        expected, 1e-12,
      ));
  });

  test("a particle covers by the profile of its recipe", (): void => {
    const point: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 };
    const hard = prepareParticleTransmittance(CAMERA, [particle(0.39, 5)], [{ radius: 0.4, cover: 1 }]);
    assert.ok(nclose(hard(point), 0.5, 1e-12));
    const ring = prepareParticleTransmittance(CAMERA, [particle(0, 5)], [{ radius: 0.2, cover: 0 }, { radius: 0.3, cover: 1 }]);
    assert.equal(ring(point), 1);
  });
});
