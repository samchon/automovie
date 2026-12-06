import { AutoMovieEngineVector3 } from "@automovie/engine";
import { assert, describe, test } from "../../../../../../../test/src/support/unit";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { onSpan } from "./onSpan";

const ROOT: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const CENTER: IAutoMovieVector3 = { x: 0, y: -4, z: 0 };

describe("onSpan", () => {
  test("meets both spheres on the side toward the given point", () => {
    // A 3-4-5 split of a 4 m line: radius 2.5 and length 2.5 meet 1.5 m out at y = -2.
    const point = onSpan(ROOT, CENTER, { x: 0, y: -2, z: 10 }, 2.5, 2.5)!;
    assert.ok(Math.abs(AutoMovieEngineVector3.distance(point, ROOT) - 2.5) <= 1e-12);
    assert.ok(Math.abs(AutoMovieEngineVector3.distance(point, CENTER) - 2.5) <= 1e-12);
    assert.ok(Math.abs(point.z - 1.5) <= 1e-12);
    assert.ok(Math.abs(point.y + 2) <= 1e-12);
  });

  test("returns the tangent point where the spheres just touch", () => {
    const point = onSpan(ROOT, CENTER, { x: 1, y: 0, z: 0 }, 1, 3)!;
    assert.ok(AutoMovieEngineVector3.distance(point, { x: 0, y: -3, z: 0 }) <= 1e-12);
  });

  test("finds none for spheres apart, nested, concentric or a point on the line", () => {
    assert.equal(onSpan(ROOT, CENTER, { x: 1, y: 0, z: 0 }, 1, 2), null);
    assert.equal(onSpan(ROOT, CENTER, { x: 1, y: 0, z: 0 }, 1, 6), null);
    assert.equal(onSpan(ROOT, ROOT, { x: 1, y: 0, z: 0 }, 1, 1), null);
    assert.equal(onSpan(ROOT, CENTER, { x: 0, y: -7, z: 0 }, 2.5, 2.5), null);
  });
});
