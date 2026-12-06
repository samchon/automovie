import type { IAutoMovieTransform } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { composeLocalTransform } from "./composeLocalTransform";

test("scales then rotates the child translation before adding the parent", (): void => {
  const parent: IAutoMovieTransform = {
    translation: { x: 10, y: 1, z: 3 },
    rotation: { x: 0, y: 0, z: 1, w: 0 },
    scale: { x: 2, y: 3, z: 4 },
  };
  const child: IAutoMovieTransform = {
    translation: { x: 1, y: 2, z: -1 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 2, z: 0.5 },
  };
  const actual: IAutoMovieTransform = composeLocalTransform(parent, child);
  assert.deepEqual(actual, {
    translation: { x: 8, y: -5, z: -1 },
    rotation: { x: 0, y: 0, z: 1, w: 0 },
    scale: { x: 2, y: 6, z: 2 },
  });
  actual.scale.x = 0;
  assert.equal(parent.scale.x, 2);
  assert.equal(child.scale.x, 1);
});
