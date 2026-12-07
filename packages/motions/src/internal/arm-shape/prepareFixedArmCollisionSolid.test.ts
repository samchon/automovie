import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { ZERO } from "../reference-frames/ZERO";
import { prepareFixedArmCollisionSolid } from "./prepareFixedArmCollisionSolid";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function frameWith(
  shape: IAutoMoviePhysicalShape,
  x: number,
): IAutoMovieMotionHumanArmGeometry.IFrame {
  const bounds: IAutoMovieMotionHumanArmGeometry.IFrameBoundsEntry = {
    centre: ZERO,
    radius: 0,
  };
  return {
    reach: { upper: 0, lower: 0, hand: 0 },
    parent: { position: ZERO, rotation: IDENTITY },
    tip: ZERO,
    surface: [],
    bounds: { upper: bounds, lower: bounds, hand: bounds },
    related: [],
    resting: [],
    colliders: [],
    shapes: [
      {
        bone: "chest",
        part: 0,
        pose: { position: { x, y: 0, z: 0 }, rotation: IDENTITY },
        shape,
        centre: { x: x + 0.5, y: 0.5, z: 0.5 },
        radius: 1,
      },
    ],
    body: [],
  };
}

describe("prepareFixedArmCollisionSolid", () => {
  test("WeakMap-caches immutable GJK solid preparation across poses, returns stable solid references and isolates distinct shapes", () => {
    const unitCubePoints: readonly IAutoMovieVector3[] = [0, 1].flatMap((x) =>
      [0, 1].flatMap((y) => [0, 1].map((z) => ({ x, y, z }))),
    );
    let pointsReadsA: number = 0;
    const sharedHull: IAutoMoviePhysicalShape = {
      id: "fixed-cube-a",
      material: "wood",
      kind: "hull",
      transform: { position: ZERO, rotation: IDENTITY },
      get points(): readonly IAutoMovieVector3[] {
        pointsReadsA++;
        return unitCubePoints;
      },
    };

    const solidAt0 = prepareFixedArmCollisionSolid(frameWith(sharedHull, 0), 0);
    const readsAfterFirst: number = pointsReadsA;
    assert.ok(readsAfterFirst > 0);

    // Second pose with identical shape reference hits WeakMap with zero additional preparations.
    const solidAt5 = prepareFixedArmCollisionSolid(frameWith(sharedHull, 5), 0);
    assert.equal(pointsReadsA, readsAfterFirst);

    // Repeated reads return the cached world solid instance; the two poses stay distinct.
    const first0 = solidAt0();
    const second0 = solidAt0();
    const first5 = solidAt5();
    assert.equal(first0, second0);
    assert.notEqual(first0, first5);

    // Verify world placement via GJK distance between the two placed cubes:
    // [0, 1] vs [5, 6] along X -> exact clearance = 4 m.
    const gjk = AutoMovieEnginePhysics.preparePhysicalShapeGjk();
    assert.ok(Math.abs(gjk(first0, first5).lower - 4) <= 1e-12);
    assert.equal(pointsReadsA, readsAfterFirst);

    // Distinct shape instance prepares independently.
    let pointsReadsB: number = 0;
    const distinctHull: IAutoMoviePhysicalShape = {
      id: "fixed-cube-b",
      material: "wood",
      kind: "hull",
      transform: { position: ZERO, rotation: IDENTITY },
      get points(): readonly IAutoMovieVector3[] {
        pointsReadsB++;
        return [0, 2].flatMap((x) =>
          [0, 2].flatMap((y) => [0, 2].map((z) => ({ x, y, z }))),
        );
      },
    };
    const solidBig = prepareFixedArmCollisionSolid(frameWith(distinctHull, 5), 0);
    assert.ok(pointsReadsB > 0);
    // [0, 1] vs [5, 7] -> clearance = 4 m; [0, 2] at x=5 vs [0, 1] at x=5 overlap (lower <= 0).
    assert.ok(Math.abs(gjk(first0, solidBig()).lower - 4) <= 1e-12);
    assert.ok(gjk(first5, solidBig()).lower <= 0);
  });

  test("defers preparation errors until the returned reader is called", () => {
    const throwingHull: IAutoMoviePhysicalShape = {
      id: "bad-hull",
      material: "wood",
      kind: "hull",
      get points(): readonly IAutoMovieVector3[] {
        throw new Error("corrupt hull vertices");
      },
      transform: { position: ZERO, rotation: IDENTITY },
    };
    const reader = prepareFixedArmCollisionSolid(frameWith(throwingHull, 0), 0);
    assert.throws(() => reader(), /corrupt hull vertices/);
  });
});
