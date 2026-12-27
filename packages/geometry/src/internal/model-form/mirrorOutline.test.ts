import type { IAutoMovieModelOutlinePoint } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { mirrorOutline } from "./mirrorOutline";
import { outlinePoints } from "./outlinePoints";

describe("The other half of an outline", (): void => {
  test("comes back in the reverse order, and a corner on the line stands once", (): void => {
    const whole: readonly IAutoMovieModelOutlinePoint[] = mirrorOutline([
      { x: 0, y: -1 },
      { x: 2, y: 0 },
      { x: 1, y: 3 },
      { across: "x" },
    ]);
    assert.deepEqual(whole, [{ x: 0, y: -1 }, { x: 2, y: 0 }, { x: 1, y: 3 }, { x: -1, y: 3 }, { x: -2, y: 0 }]);
  });

  test("lies across a line that stands off the origin", (): void => {
    assert.deepEqual(mirrorOutline([{ x: 0, y: 2 }, { x: 4, y: 2 }, { across: "y", at: 0.5 }]), [
      { x: 0, y: 2 },
      { x: 4, y: 2 },
      { x: 4, y: -1 },
      { x: 0, y: -1 },
    ]);
  });

  test("turns its arcs and bows as the corners that they stand for", (): void => {
    const half: readonly IAutoMovieModelOutlinePoint[] = [
      { x: 0.5, y: -1 },
      { bow: { x: 0.25, y: 0.125 }, segments: 4 },
      { center: { x: 1, y: 1 }, radii: { x: 0.5, y: 0.25 }, from: -30, to: 60, segments: 3 },
    ];
    const drawn = outlinePoints(half);
    for (const across of ["x", "y"] as const) {
      const image = outlinePoints(mirrorOutline([...half, { across }])).slice(drawn.length);
      assert.equal(image.length, drawn.length);
      for (const [i, point] of drawn.entries()) {
        const other = image[image.length - 1 - i]!;
        assert.ok(Math.abs(other.x - (across === "x" ? -1 : 1) * point.x) < 1e-12);
        assert.ok(Math.abs(other.y - (across === "y" ? -1 : 1) * point.y) < 1e-12);
      }
    }
  });

  test("keeps an arc round the line and a bow over it once, and doubles one beside it", (): void => {
    const dome = { center: { x: 0, y: 2 }, radii: { x: 1, y: 1 }, from: 0, to: 180, segments: 6 };
    assert.equal(mirrorOutline([{ x: 1, y: 0 }, dome, { across: "x" }]).length, 3);
    assert.equal(mirrorOutline([{ x: 1, y: 0 }, { ...dome, to: 90 }, { across: "x" }]).length, 4);
    assert.equal(mirrorOutline([{ x: 1, y: 0 }, { bow: { x: 0, y: 1 } }, { across: "x" }]).length, 3);
    assert.equal(mirrorOutline([{ x: 1, y: 0 }, { bow: { x: 0.5, y: 1 } }, { across: "x" }]).length, 4);
  });

  test("leaves an outline without a mirror and refuses one with more behind it", (): void => {
    const plain: readonly IAutoMovieModelOutlinePoint[] = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }];
    assert.equal(mirrorOutline(plain), plain);
    assert.throws(() => mirrorOutline([plain[0]!, { across: "x" }, plain[1]!]), RangeError);
  });
});
