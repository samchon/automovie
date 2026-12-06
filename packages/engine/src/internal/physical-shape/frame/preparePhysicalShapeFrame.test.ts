import type { IAutoMovieQuaternion } from "@automovie/interface";

import { assert, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalShapeFrame } from "./preparePhysicalShapeFrame";

it("places a shape frame in the parent's current axes", () => {
  const cycle: IAutoMovieQuaternion = { x: 0.5, y: 0.5, z: 0.5, w: 0.5 };
  const read = preparePhysicalShapeFrame({
    transform: {
      position: { x: 2, y: 3, z: 4 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  });
  assert.deepEqual(
    read({ position: { x: 10, y: 20, z: 30 }, rotation: cycle }),
    { centre: { x: 14, y: 22, z: 33 }, rotation: cycle },
  );
});
