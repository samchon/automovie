import type { IAutoMoviePose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { mirroredRoot } from "./mirroredRoot";

describe("mirroredRoot", () => {
  test("keeps an absent root absent", () => {
    assert.equal(mirroredRoot(null), null);
  });

  test("reflects the root's translation and turns its rotation", () => {
    const root: NonNullable<IAutoMoviePose["root"]> = {
      translation: { x: 0.4, y: 0.9, z: -0.2 },
      rotation: { x: 0.1, y: 0.2, z: 0.3, w: 0.927 },
      scale: { x: 1, y: 1, z: 1 },
    };
    assert.deepStrictEqual(mirroredRoot(root), {
      translation: { x: -0.4, y: 0.9, z: -0.2 },
      rotation: { x: 0.1, y: -0.2, z: -0.3, w: 0.927 },
      scale: { x: 1, y: 1, z: 1 },
    });
    assert.deepStrictEqual(mirroredRoot(mirroredRoot(root)), root);
  });
});
