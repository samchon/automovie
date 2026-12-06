import type {
  IAutoMovieMotionHumanSharedCarry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

import { prepareCopySharedFrame } from "./prepareCopySharedFrame";

describe("prepareCopySharedFrame", () => {
  test("isolates both records returned by a re-used rigid-frame reader", () => {
    const source: IAutoMovieRigidTransform = {
      position: { x: 0, y: 1, z: 2 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    const read = prepareCopySharedFrame(episode((time) => {
      source.position.x = time;
      return source;
    }));

    const held = read(2);
    held.position.y = 9;
    held.rotation.w = 0;
    assert.deepEqual(read(1), {
      position: { x: 1, y: 1, z: 2 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    });
    assert.equal(held.position.x, 2);
    assert.equal(read(2).position.x, 2);
  });

  test("rejects a non-unit rotation on the shared prop's input axis", () => {
    const read = prepareCopySharedFrame(episode(() => ({
      position: { x: 0, y: 1, z: 2 },
      rotation: { x: 0, y: 0, z: 0, w: 2 },
    })));

    assert.throws(() => read(2), (error: unknown): boolean => {
      assert.ok(error instanceof AutoMovieMotionHumanRefusal);
      assert.equal(error.kind, "parameter");
      assert.equal(error.axis, "sharedCarry.carton");
      assert.equal(error.value, "carton");
      return true;
    });
  });
});

function episode(
  frame: IAutoMovieMotionHumanSharedCarry.IPreparedEpisode["frame"],
): IAutoMovieMotionHumanSharedCarry.IPreparedEpisode {
  return {
    prop: "carton",
    start: 0,
    settled: 2,
    end: 3,
    roles: [
      { subject: "a", anchor: "a-grip", hand: "right", handle: "left-rail", start: 0, end: 3 },
      { subject: "b", anchor: "b-grip", hand: "left", handle: "right-rail", start: 1, end: 3 },
    ],
    frame,
  };
}
