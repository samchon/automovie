import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ZERO } from "../reference-frames/ZERO";
import { prepareHumanArmShapeGaps } from "./prepareHumanArmShapeGaps";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const RADIUS: number = 0.1;

// One sphere of radius 0.1 m whose segment stands 1 m along +x.
function frame(): IAutoMovieMotionHumanArmGeometry.IFrame {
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
        pose: { position: { x: 1, y: 0, z: 0 }, rotation: IDENTITY },
        shape: {
          id: "ball",
          material: "skin",
          kind: "sphere",
          transform: { position: ZERO, rotation: IDENTITY },
          radius: RADIUS,
        },
        centre: { x: 1, y: 0, z: 0 },
        radius: RADIUS,
      },
    ],
    body: [],
  };
}

describe("prepareHumanArmShapeGap", () => {
  const ball: IAutoMovieMotionHumanArmGeometry.IFrame = frame();
  const gap: ReturnType<ReturnType<typeof prepareHumanArmShapeGaps>> =
    prepareHumanArmShapeGaps([[ball]], [[[0]]])(ball.shapes[0]!);

  test("reads a point outside the shape as its distance to the surface", () => {
    const point = { x: 2, y: 0, z: 0 };
    assert.ok(Math.abs(gap(point, point) - (1 - RADIUS)) <= 1e-12);
  });

  test("reads a segment through the centre as the negative radius", () => {
    assert.ok(
      Math.abs(gap({ x: 1, y: -1, z: 0 }, { x: 1, y: 1, z: 0 }) + RADIUS) <=
        1e-12,
    );
  });

  test("reads a segment beside the shape at its nearest point", () => {
    // The segment x = 1.5 from y = -1 to y = 1 passes 0.5 m from the centre.
    assert.ok(
      Math.abs(
        gap({ x: 1.5, y: -1, z: 0 }, { x: 1.5, y: 1, z: 0 }) - (0.5 - RADIUS),
      ) <= 1e-12,
    );
  });

  test("shares a hull across poses within a trajectory, isolates geometries and defers invalid-shape errors", (): void => {
    const unitCubePoints: IAutoMovieVector3[] = [0, 1].flatMap((x) =>
      [0, 1].flatMap((y) => [0, 1].map((z) => ({ x, y, z }))),
    );
    let pointsReadsA: number = 0;
    const sharedHull: IAutoMoviePhysicalShape = {
      id: "cube-a",
      material: "wood",
      kind: "hull",
      transform: { position: ZERO, rotation: IDENTITY },
      get points(): IAutoMovieVector3[] {
        pointsReadsA++;
        return unitCubePoints;
      },
    };
    const makeHullFrame = (
      shape: IAutoMoviePhysicalShape,
      x: number,
    ): IAutoMovieMotionHumanArmGeometry.IFrame => ({
      ...frame(),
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
    });

    const first: IAutoMovieMotionHumanArmGeometry.IFrame = makeHullFrame(sharedHull, 0);
    const second: IAutoMovieMotionHumanArmGeometry.IFrame = makeHullFrame(sharedHull, 10);
    const gaps: ReturnType<typeof prepareHumanArmShapeGaps> =
      prepareHumanArmShapeGaps([[first, second]], [[[0], [0]]]);
    const readsAfterFirst: number = pointsReadsA;
    assert.ok(readsAfterFirst > 0);
    const gapAt0: ReturnType<typeof gaps> = gaps(first.shapes[0]!);
    const gapAt10: ReturnType<typeof gaps> = gaps(second.shapes[0]!);
    assert.equal(pointsReadsA, readsAfterFirst);

    // Interleaved queries keep their own poses strictly isolated.
    assert.ok(Math.abs(gapAt0({ x: 2, y: 0.5, z: 0.5 }, { x: 2, y: 0.5, z: 0.5 }) - 1) <= 1e-12);
    assert.ok(Math.abs(gapAt10({ x: 12, y: 0.5, z: 0.5 }, { x: 12, y: 0.5, z: 0.5 }) - 1) <= 1e-12);
    assert.ok(Math.abs(gapAt0({ x: 0.5, y: 0.5, z: 0.5 }, { x: 0.5, y: 0.5, z: 0.5 }) + 0.5) <= 1e-12);
    assert.ok(Math.abs(gapAt10({ x: 10.5, y: 0.5, z: 0.5 }, { x: 10.5, y: 0.5, z: 0.5 }) + 0.5) <= 1e-12);
    assert.equal(pointsReadsA, readsAfterFirst);

    // The next trajectory owns its preparation, even with the same input.
    const again: typeof gaps = prepareHumanArmShapeGaps([[first]], [[[0]]]);
    assert.equal(pointsReadsA, 2 * readsAfterFirst);
    assert.ok(Math.abs(again(first.shapes[0]!)({ x: 2, y: 0.5, z: 0.5 }, { x: 2, y: 0.5, z: 0.5 }) - 1) <= 1e-12);

    // A material encounter may introduce geometry absent at the knots.
    let pointsReadsB: number = 0;
    const distinctHull: IAutoMoviePhysicalShape = {
      id: "cube-b",
      material: "wood",
      kind: "hull",
      transform: { position: ZERO, rotation: IDENTITY },
      get points(): IAutoMovieVector3[] {
        pointsReadsB++;
        return [0, 2].flatMap((x) =>
          [0, 2].flatMap((y) => [0, 2].map((z) => ({ x, y, z }))),
        );
      },
    };
    const gapBig: ReturnType<typeof gaps> = gaps(makeHullFrame(distinctHull, 0).shapes[0]!);
    assert.ok(pointsReadsB > 0);
    assert.ok(Math.abs(gapBig({ x: 3, y: 1, z: 1 }, { x: 3, y: 1, z: 1 }) - 1) <= 1e-12);
    assert.ok(Math.abs(gapAt0({ x: 3, y: 0.5, z: 0.5 }, { x: 3, y: 0.5, z: 0.5 }) - 2) <= 1e-12);

    // Invalid hull defers failure until read and never corrupts valid cached shapes.
    const invalidHull: IAutoMoviePhysicalShape = {
      id: "bad-hull",
      material: "wood",
      kind: "hull",
      transform: { position: ZERO, rotation: IDENTITY },
      points: [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }],
    };
    const badGap: ReturnType<typeof gaps> = gaps(makeHullFrame(invalidHull, 0).shapes[0]!);
    assert.throws(() => badGap(ZERO, ZERO));
    assert.ok(Math.abs(gapAt0({ x: 2, y: 0.5, z: 0.5 }, { x: 2, y: 0.5, z: 0.5 }) - 1) <= 1e-12);
  });
});
