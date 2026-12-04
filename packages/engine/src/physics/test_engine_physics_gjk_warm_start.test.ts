import {
  AutoMovieEnginePhysics,
  type AutoMovieEnginePhysicsGjkTypes,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShapeBox,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { nclose } from "../../../../test/src/features/internal/nclose";

export function test_engine_physics_gjk_warm_start(): void {
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const displaced: IAutoMovieVector3 = { x: 2, y: 0, z: 0 };
  const offset: IAutoMovieVector3 = { x: 2, y: 0.25, z: 0.5 };
  const axial: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };
  const oblique: IAutoMovieVector3 = { x: -1, y: -0.25, z: 0 };
  const box: IAutoMoviePhysicalShapeBox = {
    id: "cube",
    material: "fixture",
    kind: "box",
    halfExtents: { x: 0.5, y: 0.5, z: 0.5 },
    transform: at(origin),
  };
  const place: ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid
  > = AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(box);
  for (const placed of [false, true]) {
    const floor: AutoMovieEnginePhysicsGjkTypes.PlacedPairBounds = prepare(0.5);
    const first: AutoMovieEnginePhysicsGjkTypes.IBound = floor(
      at(origin),
      at(displaced),
      axial,
    );
    const tilted: AutoMovieEnginePhysicsGjkTypes.IBound = floor(
      at(origin),
      at(displaced),
      oblique,
    );
    assert.ok(
      first.lower === 1 && first.upper === 1,
      "first axial support proves the exact distance",
    );
    const projected: number = 0.75 / Math.sqrt(17 / 16);
    assert.ok(
      tilted.lower >= 0.5 &&
    tilted.lower <= projected &&
    nclose(tilted.lower, projected, 1e-14) &&
    tilted.upper >= Math.sqrt(2) &&
    nclose(tilted.upper, Math.sqrt(2), 1e-14),
      "the oblique first probe stops at its support plane and feasible vertex",
    );
    checkAxis(tilted, oblique, displaced);
    const equal: AutoMovieEnginePhysicsGjkTypes.IBound = prepare(1)(
      at(origin),
      at(displaced),
      axial,
    );
    assert.ok(equal.lower === 1, "the exact equality keeps the floor");
    const failed: AutoMovieEnginePhysicsGjkTypes.IBound = prepare(17 / 16)(
      at(origin),
      at(offset),
      axial,
    );
    assert.ok(
      failed.lower === 1 &&
    failed.upper >= Math.sqrt(33 / 32) &&
    nclose(failed.upper, Math.sqrt(33 / 32), 1e-14) &&
    failed.upper < 17 / 16,
      "a reduced segment disproves the floor without losing the first plane",
    );
    checkAxis(failed, axial, offset);
    const reversed: AutoMovieEnginePhysicsGjkTypes.IBound = floor(
      at(displaced),
      at(origin),
      { x: 1, y: 0, z: 0 },
    );
    checkAxis(reversed, { x: 1, y: 0, z: 0 }, { x: -2, y: 0, z: 0 });
    const again: AutoMovieEnginePhysicsGjkTypes.IBound = floor(
      at(origin),
      at(displaced),
      first.axis,
    );
    checkAxis(again, axial, displaced);
    assert.ok(
      first.axis !== axial &&
    again.axis !== first.axis &&
    again.lower === first.lower &&
    again.upper === first.upper,
      "the result cannot alias the caller's seed or an earlier result",
    );
    const read: AutoMovieEnginePhysicsGjkTypes.PlacedPairBounds = prepare();
    const cold: AutoMovieEnginePhysicsGjkTypes.IBound = read(
      at(origin),
      at(displaced),
    );
    for (const seed of [origin, { x: Infinity, y: 0, z: 0 }]) {
      const absent: AutoMovieEnginePhysicsGjkTypes.IBound = read(
        at(origin),
        at(displaced),
        seed,
      );
      assert.ok(
        absent.lower === cold.lower && absent.upper === cold.upper,
        "an unusable seed gives the cold result",
      );
    }
    const wrong: AutoMovieEnginePhysicsGjkTypes.IBound = floor(
      at(origin),
      at(displaced),
      { x: 1, y: 0, z: 0 },
    );
    assert.ok(wrong.lower <= 1 && wrong.upper >= 1, "the wrong seed still encloses the gap");

    let carried: IAutoMovieVector3 | undefined = cold.axis;
    for (const next of [
      { x: 2.125, y: -0.125, z: 0.25 },
      { x: 1.75, y: 0.125, z: -0.25 },
      { x: 2, y: 0.25, z: 0.5 },
    ]) {
      const warm: AutoMovieEnginePhysicsGjkTypes.IBound = read(
        at(origin),
        at(next),
        carried,
      );
      const fresh: AutoMovieEnginePhysicsGjkTypes.IBound = read(
        at(origin),
        at(next),
      );
      carried = warm.axis;
      const expected: number = next.x - 1;
      assert.ok(
        carried !== undefined && [warm, fresh].every(({ lower, upper }) => lower <= expected && upper >= expected &&
    nclose(lower, expected, 1e-9) && nclose(upper, expected, 1e-9)),
        "the previous axis remains valid after the pair moves",
      );
    }

    function prepare(
      limit?: number,
    ): AutoMovieEnginePhysicsGjkTypes.PlacedPairBounds {
      if (placed)
        return AutoMovieEnginePhysics.preparePhysicalShapeGjkPair(
          box,
          box,
          limit,
        );
      const live: ReturnType<
        typeof AutoMovieEnginePhysics.preparePhysicalShapeGjk
      > = AutoMovieEnginePhysics.preparePhysicalShapeGjk(limit);
      return (a, b, seed) => live(place(a), place(b), seed);
    }
  }

  function checkAxis(
    bound: AutoMovieEnginePhysicsGjkTypes.IBound,
    expected: IAutoMovieVector3,
    b: IAutoMovieVector3,
  ): void {
    const axis: IAutoMovieVector3 = bound.axis!;
    const length: number = Math.hypot(axis.x, axis.y, axis.z);
    const direction: number =
      (axis.x * expected.x + axis.y * expected.y + axis.z * expected.z) /
      (length * Math.hypot(expected.x, expected.y, expected.z));
    // A unit cube contributes half the sum of the absolute components.
    const plane: number =
      (-(axis.x * b.x + axis.y * b.y + axis.z * b.z) -
        Math.abs(axis.x) -
        Math.abs(axis.y) -
        Math.abs(axis.z)) /
      length;
    assert.ok(
      nclose(direction, 1, 1e-14) && plane >= bound.lower,
      "the returned axis independently proves the lower endpoint",
    );
  }
}

function at(position: IAutoMovieVector3): IAutoMovieRigidTransform {
  return { position, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}
