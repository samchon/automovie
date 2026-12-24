import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { prepareCylinderCast } from "./prepareCylinderCast";

const p = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(Math.abs(actual[axis] - expected[axis]) <= 1e-12, `${axis}: ${actual[axis]} against ${expected[axis]}`);
}

describe("prepareCylinderCast", () => {
  /** An upright drum of half a metre about the height of one metre, four metres high. */
  const drum = prepareCylinderCast({ from: p(0, -1, 0), to: p(0, 3, 0), radius: 0.5 });

  it("meets the side at the distance of its circle", () => {
    const hit = drum(p(-5, 2, 0.3), p(2, 0, 0), 10)!;
    // A chord 0.3 off the middle of a circle of 0.5 begins at 0.4.
    assert.ok(Math.abs(hit.distance - 4.6) <= 1e-12);
    near(hit.point, p(-0.4, 2, 0.3));
    near(hit.normal, p(-0.8, 0, 0.6));
    assert.equal(drum(p(-5, 2, 0.5001), p(1, 0, 0), 10), undefined);
    assert.equal(drum(p(-5, 2, 0.3), p(1, 0, 0), 4.59), undefined);
    assert.equal(drum(p(-5, 2, 0.3), p(-1, 0, 0), 10), undefined);
  });

  it("ends flat, where a capsule goes on", () => {
    near(drum(p(-5, 2.999, 0), p(1, 0, 0), 10)!.point, p(-0.5, 2.999, 0));
    assert.equal(drum(p(-5, 3.001, 0), p(1, 0, 0), 10), undefined);
    const top = drum(p(0.4, 9, 0.2), p(0, -1, 0), 10)!;
    near(top.point, p(0.4, 3, 0.2));
    near(top.normal, p(0, 1, 0));
    near(drum(p(0.4, -9, 0.2), p(0, 1, 0), 10)!.normal, p(0, -1, 0));
    assert.equal(drum(p(0.4, 9, 0.31), p(0, -1, 0), 10), undefined);
  });

  it("tells a slanted ray on the top from one on the side and one past the rim", () => {
    // At 45 degrees down the ray is 3 high where it is `x` before the middle.
    const down = (x: number) => drum(p(x - 2, 5, 0), p(1, -1, 0), 10);
    near(down(-0.2)!.point, p(-0.2, 3, 0));
    near(down(-0.2)!.normal, p(0, 1, 0));
    near(down(-0.7)!.point, p(-0.5, 2.8, 0));
    near(down(-0.7)!.normal, p(-1, 0, 0));
    assert.equal(down(0.501), undefined);
  });

  it("answers a start inside at once, with the face behind it", () => {
    const hit = drum(p(0, 1, 0), p(1, 0, 0), 1)!;
    assert.equal(hit.distance, 0);
    near(hit.normal, p(-1, 0, 0));
  });

  it("follows an axis between any two points", () => {
    // The axis points along (2, 3, 6) / 7, square to (3, -2, 0).
    const cast = prepareCylinderCast({ from: p(1, 1, 1), to: p(3, 4, 7), radius: 0.25 });
    const side: number = Math.sqrt(13);
    const hit = cast(p(2 + 3, 2.5 - 2, 4), p(-3, 2, 0), 10)!;
    assert.ok(Math.abs(hit.distance - (side - 0.25)) <= 1e-12);
    near(hit.normal, p(3 / side, -2 / side, 0));
    const end = cast(p(-1, -2, -5), p(2, 3, 6), 10)!;
    near(end.point, p(1, 1, 1));
    near(end.normal, p(-2 / 7, -3 / 7, -6 / 7));
  });
});
