import { nclose } from "@automovie/config";
import type {
  IAutoMovieModelEllipticArc,
  IAutoMovieProfilePoint,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { sampleModelArc } from "./sampleModelArc";

const OVAL: IAutoMovieModelEllipticArc = {
  center: { x: 1, y: -2 },
  radii: { x: 3, y: 2 },
  from: 0,
  to: 360,
  segments: 12,
};

function near(a: IAutoMovieProfilePoint, b: IAutoMovieProfilePoint): boolean {
  return nclose(a.x, b.x, 1e-12) && nclose(a.y, b.y, 1e-12);
}

describe("sampleModelArc", () => {
  it("goes once round a whole ellipse without repeating its first corner", () => {
    const points: IAutoMovieProfilePoint[] = sampleModelArc(OVAL);
    assert.equal(points.length, 12);
    assert.ok(near(points[0]!, { x: 4, y: -2 }));
    assert.ok(near(points[3]!, { x: 1, y: 0 }));
    for (const { x, y } of points)
      assert.ok(nclose(((x - 1) / 3) ** 2 + ((y + 2) / 2) ** 2, 1, 1e-12));
  });

  it("holds both ends of a part, and the same corners backwards", () => {
    const there: IAutoMovieProfilePoint[] = sampleModelArc({
      ...OVAL,
      from: 30,
      to: 150,
      segments: 4,
    });
    const back: IAutoMovieProfilePoint[] = sampleModelArc({
      ...OVAL,
      from: 150,
      to: 30,
      segments: 4,
    });
    assert.equal(there.length, 5);
    there.forEach((point, k): void => assert.ok(near(point, back[4 - k]!)));
  });

  it("draws a sign's octagon by the size across its flats", () => {
    const points: IAutoMovieProfilePoint[] = sampleModelArc({
      center: { x: 0, y: 0 },
      radii: { x: 1, y: 1 },
      from: 22.5,
      to: 382.5,
      segments: 8,
      touch: "face",
    });
    const cut: number = Math.SQRT2 - 1;
    assert.ok(near(points[0]!, { x: 1, y: cut }));
    assert.ok(near(points[1]!, { x: cut, y: 1 }));
    assert.equal(points.length, 8);
  });

  it("takes the other axis from the length once round", () => {
    const points: IAutoMovieProfilePoint[] = sampleModelArc({
      ...OVAL,
      radii: { x: 0.07, perimeter: 0.45 },
      segments: 4000,
    });
    const girth: number = points.reduce((sum, { x, y }, i) => {
      const next: IAutoMovieProfilePoint = points[(i + 1) % points.length]!;
      return sum + Math.hypot(next.x - x, next.y - y);
    }, 0);
    assert.ok(nclose(girth, 0.45, 1e-4));
    assert.ok(nclose(Math.max(...points.map(({ x }) => x)), 1.07, 1e-12));
  });

  it("refuses a flat ellipse and more than a turn", () => {
    assert.throws(
      () => sampleModelArc({ ...OVAL, radii: { x: 0, y: 1 } }),
      /no positive length/,
    );
    assert.throws(() => sampleModelArc({ ...OVAL, to: 400 }), /no part/);
    assert.throws(() => sampleModelArc({ ...OVAL, segments: 2 }), /half a circle/);
    assert.throws(() => sampleModelArc({ ...OVAL, segments: 1.5 }), /whole number/);
  });
});
