import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { movedEquineStanceSupport } from "./movedEquineStanceSupport";

describe("movedEquineStanceSupport", (): void => {
  test("adds the shift to the translation and keeps the rotation", (): void => {
    const motion: AutoMovieArchetypeFrame.IMotion = {
      rotation: { x: 0, y: 0.6, z: 0, w: 0.8 },
      translation: { x: 1, y: 1.5, z: -0.25 },
    };
    assert.deepEqual(
      movedEquineStanceSupport(motion, { x: -0.5, y: 0.25, z: 0.75 }),
      {
        rotation: motion.rotation,
        translation: { x: 0.5, y: 1.75, z: 0.5 },
      },
    );
  });
});
