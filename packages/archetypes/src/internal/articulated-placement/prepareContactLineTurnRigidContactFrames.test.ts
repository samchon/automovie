import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareContactLineTurnRigidContactFrames } from "./prepareContactLineTurnRigidContactFrames";

test("keeps the original pivot through reordered signed angle reads", (): void => {
  const pivot: IAutoMovieVector3 = { x: 1, y: 0, z: 2 };
  const turn = prepareContactLineTurnRigidContactFrames(pivot, { x: 0, y: 3, z: 0 });
  pivot.x = 10;
  // The quarter-turn sends (1, 0, 2) to (2, 0, -1), before compensation.
  for (const [angle, x, z] of [
    [90, -1, 3],
    [0, 0, 0],
    [-90, 3, 1],
    [90, -1, 3],
  ] satisfies [number, number, number][]) {
    const translation: IAutoMovieVector3 = turn(angle).translation;
    assert(
      Math.hypot(translation.x - x, translation.y, translation.z - z) <= 1e-12,
    );
  }
});
