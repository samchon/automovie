import { AutoMovieEngineProjection } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { perspectiveSphereLens } from "../../../../tooling/test-runner/src/support/engine/perspectiveSphereLens";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";

/**
 * Reuse the fixed camera and crop across conservative sphere tests.
 *
 * Scenarios:
 *
 * 1. The right-half crop contains right-hand and exact centre points, clips
 *    a left-hand point, admits a right-tangent sphere, and rejects a point in
 *    front of the near plane.
 * 2. Repeated and out-of-order reads reuse the one camera and crop binding.
 * 3. A malformed crop still refuses on a side-plane read. Negative radius and
 *    depth-rejected spheres return false without raising that crop failure.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names crop contact, depth exclusion, repeated reads and failure ordering.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the same typed camera and crop through the single-sphere and prepared operations. Uses input accessors to witness common preparation and probes a malformed delivery window.
 * @evidence contracts/development/testing.md#independent-expectations At depth five the cropped gate starts at world x zero, including that boundary, and its right slope of one takes a unit-radius sphere tangent at x = 5 + sqrt(2). A point at depth zero is in front of the one-metre near plane. The rotation is needed once per one-shot query, and side admission needs the crop only for the four depth-admitted queries.
 */
export function test_engine_film_camera_projection_sphere_prepared(): void {
  let rotations: number = 0;
  let crops: number = 0;
  const lens: Parameters<
    typeof AutoMovieEngineProjection.preparePerspectiveFrustumSphere
  >[0] = {
    ...perspectiveSphereLens,
    camera: {
      position: perspectiveSphereLens.camera.position,
      get rotation() {
        ++rotations;
        return perspectiveSphereLens.camera.rotation;
      },
    },
    get crop() {
      ++crops;
      return { left: 0.5, top: 0, right: 1, bottom: 1 };
    },
  };
  const spheres: readonly (readonly [IAutoMovieVector3, number])[] = [
    [{ x: 2, y: 0, z: -5 }, 0],
    [{ x: -0.01, y: 0, z: -5 }, 0],
    [{ x: 0, y: 0, z: -5 }, 0],
    [{ x: 5 + Math.SQRT2, y: 0, z: -5 }, 1],
    [{ x: 2, y: 0, z: 0 }, 0],
  ];
  const expected: boolean[] = [true, false, true, true, false];
  function readOne([center, radius]: (typeof spheres)[number]): boolean {
    return AutoMovieEngineProjection.intersectsPerspectiveFrustumSphere({
      camera: lens.camera,
      near: lens.near,
      far: lens.far,
      halfY: lens.halfY,
      aspect: lens.aspect,
      get crop() {
        return lens.crop;
      },
      center,
      radius,
    });
  }
  TestValidator.equals("one-shot visibility", spheres.map(readOne), expected);
  TestValidator.equals(
    "one-shot bindings",
    { rotations, crops },
    { rotations: 5, crops: 4 },
  );

  rotations = 0;
  crops = 0;
  const prepared =
    AutoMovieEngineProjection.preparePerspectiveFrustumSphere(lens);
  TestValidator.equals(
    "prepared visibility stays independent of read order",
    spheres.map(([center, radius]) => prepared(center, radius)),
    expected,
  );
  TestValidator.predicate(
    "returning to the first sphere",
    prepared(...spheres[0]!),
  );
  TestValidator.equals(
    "prepared bindings",
    { rotations, crops },
    { rotations: 1, crops: 1 },
  );

  const malformed = AutoMovieEngineProjection.preparePerspectiveFrustumSphere({
    ...lens,
    crop: { left: 1, top: 0, right: 0, bottom: 1 },
  });
  TestValidator.equals(
    "negative radius checks before crop",
    malformed(spheres[0]![0], -1),
    false,
  );
  TestValidator.equals(
    "near depth checks before crop",
    malformed(...spheres[4]!),
    false,
  );
  TestValidator.predicate(
    "admitted depth reaches the same crop refusal",
    throwsError(() => malformed(...spheres[0]!), "Delivery crop edges"),
  );
}
