import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { flanked } from "./flanked";

function near(actual: readonly IAutoMovieVector3[], expected: readonly IAutoMovieVector3[]): void {
  assert.equal(actual.length, expected.length);
  actual.forEach((p: IAutoMovieVector3, i: number): void => {
    const q: IAutoMovieVector3 = expected[i]!;
    assert.ok(
      Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) <= 1e-12,
      `point ${i}: ${p.x}, ${p.y}, ${p.z} against ${q.x}, ${q.y}, ${q.z}`,
    );
  });
}

const FROM: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

test("sidesteps across the target frame before walking along it", () => {
  // Facing +Z (heading 0) the lateral axis is X: 2 m across, then 3 m ahead.
  near(flanked(0, FROM, { x: 2, y: 0, z: 3 }), [FROM, { x: 2, y: 0, z: 0 }, { x: 2, y: 0, z: 3 }]);
  // Facing +X (heading 90) the lateral axis is Z.
  near(flanked(90, FROM, { x: 3, y: 0, z: 2 }), [FROM, { x: 0, y: 0, z: 2 }, { x: 3, y: 0, z: 2 }]);
});

test("adds no corner to a straight leg along or across the frame", () => {
  const ahead: IAutoMovieVector3 = { x: 0, y: 0, z: 3 };
  const across: IAutoMovieVector3 = { x: -1.5, y: 0, z: 0 };
  assert.deepEqual(flanked(0, FROM, ahead), [FROM, ahead]);
  assert.deepEqual(flanked(0, FROM, across), [FROM, across]);
});
