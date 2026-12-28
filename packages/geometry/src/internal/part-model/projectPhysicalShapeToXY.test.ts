import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieVector2,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { identity } from "../rigid-transforms/transform/identity";
import { projectPhysicalShapeToXY } from "./projectPhysicalShapeToXY";

const UPRIGHT: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function placed(rotation: IAutoMovieQuaternion) {
  return {
    id: "solid",
    material: "wood",
    transform: { position: { x: 3, y: -1, z: 5 }, rotation },
  };
}

function near(actual: number, expected: number, within: number = 1e-12): void {
  assert.ok(Math.abs(actual - expected) < within, `${actual} against ${expected}`);
}

/** The least distance of a line through an edge, and the greatest of a corner, from a point. */
function reach(
  ring: readonly IAutoMovieVector2[],
  { x, y }: IAutoMovieVector2,
): readonly [number, number] {
  let least: number = Infinity;
  let most: number = 0;
  for (const [i, a] of ring.entries()) {
    const b = ring[(i + 1) % ring.length]!;
    const length: number = Math.hypot(b.x - a.x, b.y - a.y);
    least = Math.min(least, ((b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x)) / length);
    most = Math.max(most, Math.hypot(a.x - x, a.y - y));
  }
  return [least, most];
}

describe("projectPhysicalShapeToXY", () => {
  it("projects a turned box and a hull exactly, with their depth", () => {
    const turn: number = Math.PI / 8;
    const box: IAutoMoviePhysicalShape = {
      ...placed({ x: 0, y: Math.sin(turn), z: 0, w: Math.cos(turn) }),
      kind: "box",
      halfExtents: { x: 0.4, y: 0.5, z: 0.1 },
    };
    // By 45 degrees about +Y both half extents in the plan reach by 1 / sqrt(2) along X and Z.
    const half: number = 0.5 * Math.SQRT1_2;
    const { ring, near: front, far } = projectPhysicalShapeToXY(box, identity());
    near(measurePlanarArea(ring), 2 * half);
    near(Math.min(...ring.map(({ x }) => x)), 3 - half);
    near(Math.max(...ring.map(({ y }) => y)), -0.5);
    near(front, 5 - half);
    near(far, 5 + half);

    const hull: IAutoMoviePhysicalShape = {
      ...placed(UPRIGHT),
      kind: "hull",
      points: [
        { x: 0, y: 0, z: 0 },
        { x: 1, y: 0, z: 0 },
        { x: 0, y: 1, z: 0 },
        { x: 0.2, y: 0.2, z: 2 },
      ],
    };
    const shadow = projectPhysicalShapeToXY(hull, identity());
    near(measurePlanarArea(shadow.ring), 0.5);
    near(shadow.far, 7);
  });

  it("never states a round silhouette smaller than it is, nor 0.87 percent of its radius larger", () => {
    const center = { x: 3, y: -1 };
    const ball = projectPhysicalShapeToXY(
      { ...placed(UPRIGHT), kind: "sphere", radius: 0.25 },
      identity(),
    );
    const quarter: number = Math.SQRT1_2;
    // A capsule along the line of sight has the silhouette of its ball and its own depth.
    const lying = projectPhysicalShapeToXY(
      {
        ...placed({ x: quarter, y: 0, z: 0, w: quarter }),
        kind: "capsule",
        radius: 0.25,
        halfLength: 0.6,
      },
      identity(),
    );
    for (const [{ ring, near: front, far }, depth] of [
      [ball, 0.25],
      [lying, 0.85],
    ] as const) {
      const [least, most] = reach(ring, center);
      assert.ok(least > 0.25 - 1e-12, `${least}`);
      assert.ok(most < 0.25 * 1.0087, `${most}`);
      near(front, 5 - depth);
      near(far, 5 + depth);
    }
    const upright = projectPhysicalShapeToXY(
      { ...placed(UPRIGHT), kind: "capsule", radius: 0.25, halfLength: 0.6 },
      identity(),
    );
    const top: number = Math.max(...upright.ring.map(({ y }) => y));
    assert.ok(top > -1 + 0.85 - 1e-12 && top < -1 + 0.6 + 0.25 * 1.0087);
    near(upright.far, 5.25);

    // NM51: projected shape returns exact 2D bounding box alongside ring and Z depth.
    near(ball.left, Math.min(...ball.ring.map(({ x }) => x)));
    near(ball.right, Math.max(...ball.ring.map(({ x }) => x)));
    near(ball.bottom, Math.min(...ball.ring.map(({ y }) => y)));
    near(ball.top, Math.max(...ball.ring.map(({ y }) => y)));
  });
});
