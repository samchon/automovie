import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionFrameTargetSegment, IAutoMoviePhysicalShape, IAutoMovieQuaternion, IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { preparePhysicalShapeSurface } from "../physical-shape/ray/preparePhysicalShapeSurface";
import { prepareReadSegmentFace } from "./prepareReadSegmentFace";

const p = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const H: number = Math.SQRT1_2;

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3, label: string): void {
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(Math.abs(actual[axis] - expected[axis]) <= 1e-9, `${label} ${axis}: ${actual[axis]} against ${expected[axis]}`);
}

function beam(id: string, halfExtents: IAutoMovieVector3, position: IAutoMovieVector3): IAutoMoviePhysicalShape {
  return { kind: "box", id, material: "wood", halfExtents, transform: { position, rotation: IDENTITY } };
}

describe("prepareReadSegmentFace", (): void => {
  // A post along the link's +Y, 1 m to the child, off its axis by 0.05 m in X and 0.1 m in Z.
  const surface = preparePhysicalShapeSurface([beam("post", p(0.1, 0.5, 0.3), p(0.05, 0.5, 0.1))]);
  // Where each side lies in the link's frame at a quarter of the way, and what stands out of it.
  const sides: readonly [IAutoMovieMotionFrameTargetSegment.Face, IAutoMovieVector3, IAutoMovieVector3][] = [
    ["front", p(0, 0.25, 0.4), p(0, 0, 1)],
    ["back", p(0, 0.25, -0.2), p(0, 0, -1)],
    ["left", p(0.15, 0.25, 0), p(1, 0, 0)],
    ["right", p(-0.05, 0.25, 0), p(-1, 0, 0)],
  ];
  // A quarter turn about each axis, with where it brings a vector, written out by hand.
  const turns: readonly [string, IAutoMovieQuaternion, (v: IAutoMovieVector3) => IAutoMovieVector3][] = [
    ["X", { x: H, y: 0, z: 0, w: H }, (v) => p(v.x, -v.z, v.y)],
    ["Y", { x: 0, y: H, z: 0, w: H }, (v) => p(v.z, v.y, -v.x)],
    ["Z", { x: 0, y: 0, z: H, w: H }, (v) => p(-v.y, v.x, v.z)],
  ];

  test.each(turns)("puts all four sides on the surface of a link turned a quarter about %s", (_, rotation, turn): void => {
    for (const [face, point, normal] of sides) {
      const placed = prepareReadSegmentFace(surface, 0.25, face)({ position: p(3, 5, 7), rotation }, turn(p(0, 1, 0)))!;
      const moved: IAutoMovieVector3 = turn(point);
      near(placed.position, p(3 + moved.x, 5 + moved.y, 7 + moved.z), face);
      near(AutoMovieGeometryQuaternion.rotateVector(placed.rotation, p(0, 1, 0)), turn(normal), `${face} normal`);
      near(AutoMovieGeometryQuaternion.rotateVector(placed.rotation, p(0, 0, 1)), turn(p(0, 1, 0)), `${face} along`);
    }
  });

  test("reads nothing beside a station past the body", (): void => {
    assert.equal(prepareReadSegmentFace(surface, 5, "left")({ position: p(0, 0, 0), rotation: IDENTITY }, p(0, 1, 0)), undefined);
  });

  test("keeps the direction of an axis however short it is", (): void => {
    // A link of a tenth of a nanometre still gives the side beside it its own direction.
    const placed = prepareReadSegmentFace(surface, 0, "left")(
      { position: p(0, 0.5, 0), rotation: IDENTITY }, p(0, 1e-10, 0),
    )!;
    near(AutoMovieGeometryQuaternion.rotateVector(placed.rotation, p(0, 0, 1)), p(0, 1, 0), "short axis");
  });

  test("turns a side square to its axis by a direction of the link", (): void => {
    // The axis runs straight into the front, so +Y of the link gives the surface its direction.
    const placed = prepareReadSegmentFace(surface, 0.5, "front")(
      { position: p(0, 0, 0), rotation: IDENTITY }, p(0, 0, 0.2),
    )!;
    near(placed.position, p(0, 0, 0.4), "end");
    near(AutoMovieGeometryQuaternion.rotateVector(placed.rotation, p(0, 1, 0)), p(0, 0, 1), "end normal");
    near(AutoMovieGeometryQuaternion.rotateVector(placed.rotation, p(0, 0, 1)), p(0, 1, 0), "end along");
  });
});
