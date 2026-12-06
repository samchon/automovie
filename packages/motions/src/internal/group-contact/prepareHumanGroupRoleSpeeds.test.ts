import type { IAutoMovieMotionInterval } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IHumanGroupArticulation } from "./IHumanGroupArticulation";
import type { IHumanGroupSpeed } from "./IHumanGroupSpeed";
import { prepareHumanGroupRoleSpeeds } from "./prepareHumanGroupRoleSpeeds";

/** An articulation whose bound is the window's length, counting its reads. */
function counted(unbounded: (window: IAutoMovieMotionInterval) => boolean = () => false) {
  const reads: IAutoMovieMotionInterval[] = [];
  const articulation: IHumanGroupArticulation = {
    success: true,
    keys: [1],
    speed: (window: IAutoMovieMotionInterval): IHumanGroupSpeed | undefined => {
      reads.push(window);
      return unbounded(window) ? undefined : { distance: window.end - window.start, angle: window.start };
    },
  };
  return { articulation, reads };
}

describe("prepareHumanGroupRoleSpeeds", () => {
  test("bounds each distinct window once, whichever incident pairs share it", () => {
    const { articulation, reads } = counted();
    const prepared = prepareHumanGroupRoleSpeeds(articulation, [
      [0, 1, 2],
      [0, 1, 3],
      [1, 2],
    ]);
    assert.deepEqual(reads, [
      { start: 0, end: 1 },
      { start: 1, end: 2 },
      { start: 1, end: 3 },
    ]);
    assert.deepEqual(prepared.speed({ start: 1, end: 3 }), { distance: 2, angle: 1 });
    assert.deepEqual(prepared.speed({ start: 0, end: 1 }), { distance: 1, angle: 0 });
    assert.equal(reads.length, 3);
    assert.deepEqual(prepared.keys, articulation.keys);
  });

  test("keeps an unbounded window unbounded without bounding it again", () => {
    const { articulation, reads } = counted(({ start }) => start === 1);
    const prepared = prepareHumanGroupRoleSpeeds(articulation, [[0, 1, 2]]);
    assert.equal(prepared.speed({ start: 1, end: 2 }), undefined);
    assert.equal(reads.length, 2);
  });

  test("rejects a window no incident pair prepared", () => {
    const { articulation } = counted();
    const prepared = prepareHumanGroupRoleSpeeds(articulation, [[0, 1]]);
    assert.throws(() => prepared.speed({ start: 0, end: 2 }));
    assert.throws(() => prepared.speed({ start: 5, end: 6 }));
  });
});
