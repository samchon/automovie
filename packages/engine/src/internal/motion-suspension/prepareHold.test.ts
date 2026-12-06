import type { IAutoMovieMotionSuspension } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHold } from "./prepareHold";

describe("prepareHold", () => {
  test("returns equal offsets that edits of a read or of the source leave apart", () => {
    const source: IAutoMovieMotionSuspension.ISample = {
      pitch: 1,
      roll: 2,
      heave: 3,
      offset: {
        translation: { x: 0, y: 3, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
    };
    const hold = prepareHold(source);
    const first = hold();
    assert.deepEqual(first, source);
    first.offset.translation.y = -1;
    first.offset.rotation.w = 0;
    first.offset.scale.x = 2;
    source.offset.translation.x = 9;
    assert.deepEqual(hold().offset, {
      translation: { x: 0, y: 3, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    });
  });
});
