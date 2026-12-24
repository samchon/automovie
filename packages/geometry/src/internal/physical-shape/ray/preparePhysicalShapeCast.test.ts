import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { IAutoMoviePhysicalShape, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import { preparePhysicalShapeCast } from "./preparePhysicalShapeCast";

const H: number = Math.SQRT1_2;
const HERE: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const p = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
const base = { id: "a", material: "m", transform: HERE };

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(Math.abs(actual[axis] - expected[axis]) <= 1e-12, `${axis}: ${actual[axis]} against ${expected[axis]}`);
}

describe("preparePhysicalShapeCast", () => {
  it("meets a ball on its axis, off its axis and never beside it", () => {
    const cast = preparePhysicalShapeCast({ ...base, kind: "sphere", radius: 5 })(HERE);
    const hit = cast(p(-10, 3, 0), p(2, 0, 0), 100)!;
    assert.equal(hit.distance, 6);
    near(hit.point, p(-4, 3, 0));
    near(hit.normal, p(-0.8, 0.6, 0));
    assert.equal(cast(p(-10, 3, 0), p(1, 0, 0), 5.9), undefined);
    assert.equal(cast(p(-10, 5.0001, 0), p(1, 0, 0), 100), undefined);
    assert.equal(cast(p(-10, 3, 0), p(-1, 0, 0), 100), undefined);
  });

  it("meets a box turned and moved by its pose, and a face it runs along", () => {
    const box: IAutoMoviePhysicalShape = { ...base, kind: "box", halfExtents: p(1, 2, 3) };
    // A quarter turn about Z lays the 2 m half extent along X.
    const cast = preparePhysicalShapeCast(box)({ position: p(10, 0, 0), rotation: { x: 0, y: 0, z: H, w: H } });
    const hit = cast(p(0, 0.5, 0), p(1, 0, 0), 100)!;
    near(hit.point, p(8, 0.5, 0));
    near(hit.normal, p(-1, 0, 0));
    // A millimetre above a face of a hundred metres is a miss; a millimetre below it, a hit at the end.
    const slab = preparePhysicalShapeCast({ ...box, halfExtents: p(50, 1, 50) })(HERE);
    assert.equal(slab(p(-60, 1.001, 0), p(1, 0, 0), 200), undefined);
    near(slab(p(-60, 0.999, 0), p(1, 0, 0), 200)!.point, p(-50, 0.999, 0));
  });

  it("meets a capsule on its side and on both ends", () => {
    const cast = preparePhysicalShapeCast({ ...base, kind: "capsule", radius: 1, halfLength: 2 })(HERE);
    near(cast(p(-5, 1.5, 0), p(1, 0, 0), 10)!.point, p(-1, 1.5, 0));
    near(cast(p(0, 9, 0), p(0, -1, 0), 10)!.point, p(0, 3, 0));
    near(cast(p(-5, -2.6, 0), p(1, 0, 0), 10)!.point, p(-0.8, -2.6, 0));
    near(cast(p(-5, -2.6, 0), p(1, 0, 0), 10)!.normal, p(-0.8, -0.6, 0));
    assert.equal(cast(p(-5, 3.001, 0), p(1, 0, 0), 10), undefined);
  });

  it("meets a hull on the face in front of the ray", () => {
    const points: IAutoMovieVector3[] = [p(0, 0, 0), p(1, 0, 0), p(0, 1, 0), p(0, 0, 1)];
    const cast = preparePhysicalShapeCast({ ...base, kind: "hull", points })(HERE);
    const hit = cast(p(1, 1, 1), p(-1, -1, -1), 10)!;
    near(hit.point, p(1 / 3, 1 / 3, 1 / 3));
    near(hit.normal, p(1 / Math.sqrt(3), 1 / Math.sqrt(3), 1 / Math.sqrt(3)));
  });

  it("answers a start inside at once, with the face behind it", () => {
    const hit = preparePhysicalShapeCast({ ...base, kind: "box", halfExtents: p(1, 1, 1) })(HERE)(p(0.5, 0, 0), p(1, 0, 0), 1)!;
    assert.equal(hit.distance, 0);
    near(hit.normal, p(-1, 0, 0));
  });
});
