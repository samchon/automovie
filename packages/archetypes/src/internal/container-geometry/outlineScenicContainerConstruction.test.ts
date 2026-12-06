import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { outlineScenicContainerConstruction } from "./outlineScenicContainerConstruction";

function near(actual: IAutoMovieVector3 | undefined, expected: IAutoMovieVector3): void {
  assert(actual !== undefined);
  assert.ok(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12,
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

test("rings eight points at 45 degree steps on the ellipse the width and depth span, at one height", (): void => {
  const outline: IAutoMovieVector3[] = outlineScenicContainerConstruction(0.4, 0.3, 0.12);
  assert.equal(outline.length, 8);
  outline.forEach((point: IAutoMovieVector3, k: number): void => {
    const angle: number = (k * Math.PI) / 4;
    near(point, { x: 0.2 * Math.cos(angle), y: 0.12, z: 0.15 * Math.sin(angle) });
  });
  near(outline[0], { x: 0.2, y: 0.12, z: 0 });
  near(outline[2], { x: 0, y: 0.12, z: 0.15 });
});
