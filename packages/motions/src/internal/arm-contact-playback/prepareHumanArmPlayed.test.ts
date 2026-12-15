import { nclose } from "@automovie/config";
import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanArmPlayed } from "./prepareHumanArmPlayed";

test("digit tracks bind each station once and sample in either direction without rebinding", (): void => {
  type Joints = IAutoMovieMotionHumanPosture["joints"];
  const reads: number[] = [0, 0, 0, 0];
  function station(index: number, angle: number): Joints {
    return {
      get rightIndexDistal(): [number, number, number] {
        reads[index] = reads[index]! + 1;
        return [angle, -angle, angle / 2];
      },
    };
  }
  const first: Joints = station(0, 0);
  const middle: Joints = {
    get rightIndexDistal(): [number, number, number] {
      reads[1] = reads[1]! + 1;
      return [12, -12, 6];
    },
    get leftThumbDistal(): [number, number, number] {
      reads[3] = reads[3]! + 1;
      return [3, 2, 1];
    },
  };
  const last: Joints = station(2, 4);
  const play: ReturnType<typeof prepareHumanArmPlayed> =
    prepareHumanArmPlayed([0, 1, 3], [first, middle, last]);
  assert.deepEqual(reads, [1, 1, 1, 1]);
  const still: ReturnType<typeof prepareHumanArmPlayed> =
    prepareHumanArmPlayed([0, 1, 3], [middle, middle, middle]);
  assert.equal(play(-1), first);
  assert.equal(play(4), last);
  for (const [t, angle] of [[2, 8], [1, 12], [0.25, 3], [2.5, 6], [2, 8]] as const) {
    const sample: Joints = play(t);
    assert.ok(nclose(sample.rightIndexDistal![0], angle, 0));
    assert.ok(nclose(sample.rightIndexDistal![1], -angle, 0));
    assert.ok(nclose(sample.rightIndexDistal![2], angle / 2, 0));
    assert.ok(nclose(sample.leftThumbDistal![0], 3, 0));
    assert.equal(still(t), middle);
    assert.deepEqual(reads, [1, 1, 1, 1]);
  }
});

test("a missing digit borrows only the opposite endpoint of its own interval", (): void => {
  const play: ReturnType<typeof prepareHumanArmPlayed> = prepareHumanArmPlayed(
    [0, 1, 2, 3],
    [{ leftIndexDistal: [4, 0, 0] }, {}, {}, { leftIndexDistal: [8, 0, 0] }],
  );
  assert.ok(nclose(play(2.5).leftIndexDistal![0], 8, 0));
  assert.equal(play(1.5).leftIndexDistal, undefined);
  assert.ok(nclose(play(0.5).leftIndexDistal![0], 4, 0));
});
