import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IEquineStirrupSection } from "./IEquineStirrupSection";
import { tangentsEquineStirrup } from "./tangentsEquineStirrup";

import { EQUINE_STIRRUP_LEATHER_RADIUS } from "./EQUINE_STIRRUP_LEATHER_RADIUS";

describe("tangentsEquineStirrup", (): void => {
  test("wraps a half turn of the leather's own radius in two tangent runs", (): void => {
    // acos(r / 2r) = 60 degrees, so a half turn takes two 90-degree runs whose
    // corners lie r√2 out, at (−r, −r) and (r, −r).
    const r: number = EQUINE_STIRRUP_LEATHER_RADIUS;
    const points: IEquineStirrupSection[] = tangentsEquineStirrup(
      r,
      Math.PI,
      2 * Math.PI,
    );
    const expected: readonly IEquineStirrupSection[] = [
      { x: -r, y: 0 },
      { x: -r, y: -r },
      { x: r, y: -r },
      { x: r, y: 0 },
    ];
    assert.equal(points.length, expected.length);
    for (const [index, point] of points.entries()) {
      const want: IEquineStirrupSection | undefined = expected[index];
      if (want === undefined) return assert.fail(`no point ${index}`);
      assert.ok(Math.abs(point.x - want.x) < 1e-15, `x of ${index}`);
      assert.ok(Math.abs(point.y - want.y) < 1e-15, `y of ${index}`);
    }
  });

  test("keeps every run tangent to the circle and each corner within one leather radius", (): void => {
    const radius: number = 0.013;
    const points: IEquineStirrupSection[] = tangentsEquineStirrup(
      radius,
      0.25,
      2.75,
    );
    const first: IEquineStirrupSection | undefined = points[0];
    const last: IEquineStirrupSection | undefined = points.at(-1);
    if (first === undefined || last === undefined)
      return assert.fail("no polygon");
    assert.ok(Math.abs(Math.hypot(first.x, first.y) - radius) < 1e-15);
    assert.ok(Math.abs(Math.atan2(first.y, first.x) - 0.25) < 1e-12);
    assert.ok(Math.abs(Math.atan2(last.y, last.x) - 2.75) < 1e-12);
    for (let index: number = 1; index < points.length; ++index) {
      const a: IEquineStirrupSection | undefined = points[index - 1];
      const b: IEquineStirrupSection | undefined = points[index];
      if (a === undefined || b === undefined) return assert.fail("gap");
      // The origin's distance from the run's line equals the radius.
      const cross: number = a.x * b.y - a.y * b.x;
      const length: number = Math.hypot(b.x - a.x, b.y - a.y);
      assert.ok(Math.abs(Math.abs(cross) / length - radius) < 1e-12);
      assert.ok(
        Math.hypot(b.x, b.y) - radius <= EQUINE_STIRRUP_LEATHER_RADIUS + 1e-15,
      );
    }
  });
});
