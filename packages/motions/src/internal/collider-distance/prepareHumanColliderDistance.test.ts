import { nclose, throwsError } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanColliders, IAutoMoviePhysicalShapeSphere, AutoMovieHumanoidBone, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { prepareHumanColliderDistance } from "./prepareHumanColliderDistance";

import { AutoMovieEngineQuaternion } from "@automovie/engine";
const ID = { x: 0, y: 0, z: 0, w: 1 } as const;

function placedSphere(
  x: number,
  radius: number,
): IAutoMovieMotionHumanColliders.IPlaced {
  const shape: IAutoMoviePhysicalShapeSphere = {
    id: `s-${x}`,
    kind: "sphere",
    material: "rigid",
    radius,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: ID },
  };
  return {
    bone: "hips",
    pose: { position: { x, y: 0, z: 0 }, rotation: ID },
    shapes: [shape],
  };
}

describe("prepareHumanColliderDistance", () => {
  test("returns the minimum clearance across placed colliders and throws on empty placements", () => {
    assert.throws(
      () =>
        prepareHumanColliderDistance([])(
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 1, z: 0 },
        ),
      /colliders/,
    );
    const read = prepareHumanColliderDistance([
      placedSphere(1.0, 0.1),
      placedSphere(0.4, 0.05),
    ]);
    // Distance from origin-to-(0,1,0) line to sphere at x=0.4 (r=0.05) is 0.35 m (< 0.9 m).
    const hit = read({ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 });
    assert.equal(hit.bone, "hips");
    assert.ok(nclose(hit.distance, 0.35, 1e-12));
  });
});

/**
 * `HumanColliderDistance` reduces a posed body's colliders to one signed
 * distance from a segment: the least over every shape, each placed by its
 * segment's pose and its own bone-local transform, negative inside, with the
 * bone it was measured to; the first strict minimum wins, and a shape whose
 * bounding sphere lies beyond the best found is passed over, which cannot
 * change it. A taper widens the segment by its radius.
 *
 * A head sphere of 0.1 m at the origin; a chest sphere of 0.2 m 0.2 m up its
 * segment's Y, the segment at (1, 0, 0) turned 90 degrees about +Z, so the
 * sphere's centre is at (0.8, 0, 0).
 *
 * Scenarios:
 *
 * 1. From (0.45, 0, 0) the chest is nearest, 0.15 m: its placement composed.
 * 2. From (0, 0, 0.05) the head, −0.05 m: inside it.
 * 3. From the segment (0, 0.5, 0) to (0.8, 0.5, 0) the chest, 0.3 m, and widened
 *    by 0.05 m at both ends, 0.25 m.
 * 4. Two equal spheres at the origin, the head's first: the head, the first strict
 *    minimum.
 * 5. Prepared readings in either order retain the analytic distances and
 *    first-minimum ownership.
 * 6. A body without colliders has no distance.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines signed collider distance, composed bone placement, stable ties and prepared out-of-order reads.
 * @evidence contracts/development/testing.md#behavioral-verification Queries two sphere colliders with point and tapered segment probes, then tests a tie, empty body and reversed prepared reads.
 * @evidence contracts/development/testing.md#independent-expectations The composed chest at x = 0.8 gives 0.15 m from x = 0.45, the interior head yields −0.05 m and adding 0.05 taper reduces 0.3 m to 0.25.
 */
describe("prepareHumanColliderDistance placed", () => {
  /** Rounding of one sphere's placement and distance, metres. */
  const ROUNDING: number = 1e-12;

  /** No turn. */
  const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

  /** A segment placed by a pose, carrying one sphere at a local offset. */
  function sphere(
    bone: AutoMovieHumanoidBone,
    position: IAutoMovieVector3,
    turn: number,
    offset: IAutoMovieVector3,
    radius: number,
  ): IAutoMovieMotionHumanColliders.IPlaced {
    return {
      bone,
      pose: {
        position,
        rotation: AutoMovieEngineQuaternion.prepareAxisAngle({
          x: 0,
          y: 0,
          z: 1,
        })(turn),
      },
      shapes: [
        {
          id: "ball",
          material: "skin",
          transform: { position: offset, rotation: IDENTITY },
          kind: "sphere",
          radius,
        },
      ],
    };
  }

  test("measures the least placed distance, first strict minimum first, bounds skipped and tapers widened", () => {
    const body: IAutoMovieMotionHumanColliders.IPlaced[] = [
      sphere("head", { x: 0, y: 0, z: 0 }, 0, { x: 0, y: 0, z: 0 }, 0.1),
      sphere("chest", { x: 1, y: 0, z: 0 }, 90, { x: 0, y: 0.2, z: 0 }, 0.2),
    ];
    const read = prepareHumanColliderDistance(body);
    function at(
      a: IAutoMovieVector3,
      b: IAutoMovieVector3 = a,
      taper?: readonly [number, number],
    ): IAutoMovieMotionHumanColliders.IDistance {
      return read(a, b, taper);
    }
    function is(
      found: IAutoMovieMotionHumanColliders.IDistance,
      distance: number,
      bone: AutoMovieHumanoidBone,
    ): boolean {
      return nclose(found.distance, distance, ROUNDING) && found.bone === bone;
    }

    // 1. The placed chest.
    assert.ok(is(at({ x: 0.45, y: 0, z: 0 }), 0.15, "chest"), "the placed chest is nearest");

    // 2. Inside the head.
    assert.ok(is(at({ x: 0, y: 0, z: 0.05 }), -0.05, "head"), "inside the head");

    // 3. A segment, bare and widened.
    const a: IAutoMovieVector3 = { x: 0, y: 0.5, z: 0 };
    const b: IAutoMovieVector3 = { x: 0.8, y: 0.5, z: 0 };
    assert.ok(is(at(a, b), 0.3, "chest") && is(at(a, b, [0.05, 0.05]), 0.25, "chest"), "a segment and its taper");

    // 4. A tie.
    const twins: IAutoMovieMotionHumanColliders.IPlaced[] = [
      sphere("head", { x: 0, y: 0, z: 0 }, 0, { x: 0, y: 0, z: 0 }, 0.1),
      sphere("neck", { x: 0, y: 0, z: 0 }, 0, { x: 0, y: 0, z: 0 }, 0.1),
    ];
    assert.deepStrictEqual(prepareHumanColliderDistance(twins)(b, b).bone, "head", "the first strict minimum");

    // 5. The prepared reader.
    assert.ok(is(read(a, b, [0.05, 0.05]), 0.25, "chest") &&
        is(
          read({ x: 0, y: 0, z: 0.05 }, { x: 0, y: 0, z: 0.05 }),
          -0.05,
          "head",
        ) &&
        is(read(a, b), 0.3, "chest") &&
        prepareHumanColliderDistance(twins)(b, b).bone === "head", "the prepared reader returns independent distances after a reverse seek");

    // 6. No colliders.
    assert.ok(throwsError(
        (): IAutoMovieMotionHumanColliders.IDistance =>
          prepareHumanColliderDistance([])(a, b),
        "A body without colliders has no distance",
      ), "no colliders, no distance");
  });
});
