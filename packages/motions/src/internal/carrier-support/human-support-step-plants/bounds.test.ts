import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IBounds } from "./IBounds";
import type { ISurface } from "./ISurface";
import { bounds } from "./bounds";

const SOLE: readonly IAutoMovieVector3[] = [
  { x: 1.1, y: 0.3, z: 2.0 },
  { x: 0.9, y: 0.3, z: 2.25 },
  { x: 1.0, y: 0.2, z: 1.8 },
];

function close(a: IBounds, b: IBounds): boolean {
  return (
    Math.abs(a.left - b.left) < 1e-12 &&
    Math.abs(a.right - b.right) < 1e-12 &&
    Math.abs(a.back - b.back) < 1e-12 &&
    Math.abs(a.front - b.front) < 1e-12
  );
}

describe("bounds", () => {
  test("spans the sole's side and length extents on a level surface", () => {
    const surface: ISurface = {
      origin: { x: 1, y: 0, z: 2 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      width: 1,
      depth: 1,
    };
    assert.ok(
      close(bounds(surface, SOLE), {
        left: -0.1,
        right: 0.1,
        back: -0.2,
        front: 0.25,
      }),
    );
  });

  test("measures along the surface's own axes", () => {
    // A half turn about up swaps left with right and back with front.
    const surface: ISurface = {
      origin: { x: 1, y: 0, z: 2 },
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(180),
      width: 1,
      depth: 1,
    };
    assert.ok(
      close(bounds(surface, SOLE), {
        left: -0.1,
        right: 0.1,
        back: -0.25,
        front: 0.2,
      }),
    );
  });
});
