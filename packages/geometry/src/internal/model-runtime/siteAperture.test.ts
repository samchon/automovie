import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { identity } from "../rigid-transforms/transform/identity";
import { prepareAxisAngle, rotateVector } from "../rotation/quaternion";
import { siteAperture } from "./siteAperture";

const STILL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function capsule(
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  halfLength: number,
  radius: number,
): IAutoMoviePhysicalShape {
  return {
    id: "cap",
    material: "steel",
    kind: "capsule",
    halfLength,
    radius,
    transform: { position, rotation },
  };
}

describe("siteAperture", (): void => {
  test("solves vertical and horizontal capsules analytically without bisection and matches oblique and tangent controls", (): void => {
    const origin = identity();

    // 1. Vertical capsule witness: center (2, 2, 0), halfLength 1, radius 2 -> exact minimum 2 - sqrt(3), 0 bisections.
    let verticalSteps: number = 0;
    const vertical: number = siteAperture(
      origin,
      [[capsule({ x: 2, y: 2, z: 0 }, STILL, 1, 2)]],
      (n) => {
        verticalSteps += n;
      },
    );
    assert.ok(
      Math.abs(vertical - (2 - Math.sqrt(3))) <= 1e-14,
      `expected 2 - sqrt(3), got ${vertical}`,
    );
    assert.equal(verticalSteps, 0, `expected 0 bisections for vertical capsule, got ${verticalSteps}`);

    // 2. Vertical capsule crossing y = 0: center (2, 0.25, 0), halfLength 1, radius 1 -> exact minimum 1, 0 bisections.
    let midSteps: number = 0;
    const mid: number = siteAperture(
      origin,
      [[capsule({ x: 2, y: 0.25, z: 0 }, STILL, 1, 1)]],
      (n) => {
        midSteps += n;
      },
    );
    assert.ok(Math.abs(mid - 1) <= 1e-14, `expected 1, got ${mid}`);
    assert.equal(midSteps, 0, `expected 0 bisections for mid-plane vertical capsule, got ${midSteps}`);

    // 3. Horizontal capsule: rotated 90 deg around Z (axis along X), center (2, 0.6, 0), halfLength 1, radius 1.
    //    Closest spine point is (1, 0.6, 0) -> d = 1, width = sqrt(1 - 0.36) = 0.8 -> exact minimum 0.2, 0 bisections.
    const horizontalRot: IAutoMovieQuaternion = prepareAxisAngle({ x: 0, y: 0, z: 1 })(90);
    let horizSteps: number = 0;
    const horiz: number = siteAperture(
      origin,
      [[capsule({ x: 2, y: 0.6, z: 0 }, horizontalRot, 1, 1)]],
      (n) => {
        horizSteps += n;
      },
    );
    assert.ok(Math.abs(horiz - 0.2) <= 1e-14, `expected 0.2, got ${horiz}`);
    assert.equal(horizSteps, 0, `expected 0 bisections for horizontal capsule, got ${horizSteps}`);

    // 4. Oblique interior-minimum control: rotated 45 deg around Z, center (2, 0.5, 1), halfLength 2, radius 1.5.
    const obliqueRot: IAutoMovieQuaternion = prepareAxisAngle({ x: 0, y: 0, z: 1 })(45);
    const obliqueCenter: IAutoMovieVector3 = { x: 2, y: 0.5, z: 1 };
    const obliqueAxis: IAutoMovieVector3 = rotateVector(obliqueRot, { x: 0, y: 1, z: 0 });
    let obliqueSteps: number = 0;
    const oblique: number = siteAperture(
      origin,
      [[capsule(obliqueCenter, obliqueRot, 2, 1.5)]],
      (n) => {
        obliqueSteps += n;
      },
    );
    // Independent dense oracle over [-2, 2].
    let oracle: number = Infinity;
    for (let i: number = 0; i <= 4000; ++i) {
      const t: number = -2 + (4 * i) / 4000;
      const cy: number = obliqueCenter.y + t * obliqueAxis.y;
      if (Math.abs(cy) > 1.5) continue;
      const cx: number = obliqueCenter.x + t * obliqueAxis.x;
      const cz: number = obliqueCenter.z + t * obliqueAxis.z;
      oracle = Math.min(oracle, Math.hypot(cx, cz) - Math.sqrt(1.5 * 1.5 - cy * cy));
    }
    assert.ok(Math.abs(oblique - oracle) <= 1e-6, `oblique ${oblique} vs oracle ${oracle}`);
    assert.ok(oblique <= oracle + 1e-12, `oblique ${oblique} exceeded sampled oracle ${oracle}`);
    assert.ok(obliqueSteps > 0, `oblique interior control must exercise bisection, got ${obliqueSteps}`);

    // 5. Tangent control: vertical capsule at (2, 0, 0), halfLength 1, radius 2 touches origin (aperture 0 -> throws).
    assert.throws(
      () => siteAperture(origin, [[capsule({ x: 2, y: 0, z: 0 }, STILL, 1, 2)]]),
      /No finite positive circular opening/u,
    );
  });
});
