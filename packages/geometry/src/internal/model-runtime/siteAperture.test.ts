import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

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

/** The opening beside one capsule, and the square roots taken for it. Each place on the spine takes two. */
function measure(shape: IAutoMoviePhysicalShape): { readonly radius: number; readonly roots: number } {
  const roots = vi.spyOn(Math, "sqrt");
  try {
    const radius: number = siteAperture(identity(), [[shape]]);
    return { radius, roots: roots.mock.calls.length };
  } finally {
    roots.mockRestore();
  }
}

/** Roots of a closed answer: its place, and as much again for the frames of the site and the solid. */
const CLOSED: number = 8;

describe("siteAperture", (): void => {
  test("solves vertical and horizontal capsules analytically without bisection and matches oblique and tangent controls", (): void => {
    // 1. Vertical capsule witness: center (2, 2, 0), halfLength 1, radius 2 -> exact minimum 2 - sqrt(3).
    const vertical = measure(capsule({ x: 2, y: 2, z: 0 }, STILL, 1, 2));
    assert.ok(
      Math.abs(vertical.radius - (2 - Math.sqrt(3))) <= 1e-14,
      `expected 2 - sqrt(3), got ${vertical.radius}`,
    );
    assert.ok(vertical.roots <= CLOSED, `vertical capsule took ${vertical.roots} roots`);

    // 2. Vertical capsule crossing y = 0: center (2, 0.25, 0), halfLength 1, radius 1 -> exact minimum 1.
    const mid = measure(capsule({ x: 2, y: 0.25, z: 0 }, STILL, 1, 1));
    assert.ok(Math.abs(mid.radius - 1) <= 1e-14, `expected 1, got ${mid.radius}`);
    assert.ok(mid.roots <= CLOSED, `mid-plane vertical capsule took ${mid.roots} roots`);

    // 3. Horizontal capsule: rotated 90 deg around Z (axis along X), center (2, 0.6, 0), halfLength 1, radius 1.
    //    Closest spine point is (1, 0.6, 0) -> d = 1, width = sqrt(1 - 0.36) = 0.8 -> exact minimum 0.2.
    const horizontalRot: IAutoMovieQuaternion = prepareAxisAngle({ x: 0, y: 0, z: 1 })(90);
    const horizontal = measure(capsule({ x: 2, y: 0.6, z: 0 }, horizontalRot, 1, 1));
    assert.ok(Math.abs(horizontal.radius - 0.2) <= 1e-14, `expected 0.2, got ${horizontal.radius}`);
    assert.ok(horizontal.roots <= CLOSED, `horizontal capsule took ${horizontal.roots} roots`);

    // 4. Oblique interior-minimum control: rotated 45 deg around Z, center (2, 0.5, 1), halfLength 2, radius 1.5.
    const obliqueRot: IAutoMovieQuaternion = prepareAxisAngle({ x: 0, y: 0, z: 1 })(45);
    const obliqueCenter: IAutoMovieVector3 = { x: 2, y: 0.5, z: 1 };
    const obliqueAxis: IAutoMovieVector3 = rotateVector(obliqueRot, { x: 0, y: 1, z: 0 });
    const oblique = measure(capsule(obliqueCenter, obliqueRot, 2, 1.5));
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
    assert.ok(Math.abs(oblique.radius - oracle) <= 1e-6, `oblique ${oblique.radius} vs oracle ${oracle}`);
    assert.ok(oblique.radius <= oracle + 1e-12, `oblique ${oblique.radius} exceeded sampled oracle ${oracle}`);
    // Only this case halves an interval, which costs far more than a closed answer.
    assert.ok(oblique.roots > 2 * CLOSED, `oblique capsule took ${oblique.roots} roots`);

    // 5. Tangent control: vertical capsule at (2, 0, 0), halfLength 1, radius 2 touches origin (aperture 0 -> throws).
    assert.throws(
      () => measure(capsule({ x: 2, y: 0, z: 0 }, STILL, 1, 2)),
      /No finite positive circular opening/u,
    );
  });
});
