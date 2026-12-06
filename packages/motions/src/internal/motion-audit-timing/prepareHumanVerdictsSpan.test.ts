import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanVerdictsSpan } from "./prepareHumanVerdictsSpan";

/** A 10 s motion with one action from 2 to 8 s, entered at 3, counting its reads. */
function countedMotion(): {
  motion: IAutoMovieMotionHumanAuditMotion;
  prepared: () => number;
  read: number[];
} {
  let prepared: number = 0;
  const read: number[] = [];
  return {
    motion: {
      end: 10,
      bones: () => {
        ++prepared;
        return (seconds: number): IAutoMovieResolvedBones => {
          read.push(seconds);
          return [];
        };
      },
      segments: () => [
        {
          name: "walk",
          offset: 2,
          entryTime: 3,
          end: 8,
          plan: { end: 6, contacts: [] },
        },
      ],
      water: () => (seconds: number): boolean => seconds > 4.5,
    },
    prepared: (): number => prepared,
    read,
  };
}

describe("prepareHumanVerdictsSpan", () => {
  test("returns the motion itself for the whole film", () => {
    const { motion } = countedMotion();
    assert.equal(prepareHumanVerdictsSpan(motion, 0, 10), motion);
  });

  test("rebases reads, water and action times on the span's first second", () => {
    const { motion, read } = countedMotion();
    const span = prepareHumanVerdictsSpan(motion, 4, 9);
    assert.equal(span.end, 5);
    span.bones("a")(1);
    assert.deepEqual(read, [5]);
    assert.deepEqual([span.water!("a")(0.25), span.water!("a")(1)], [false, true]);
    const { offset, entryTime, end } = span.segments("a")[0]!;
    assert.deepEqual([offset, entryTime, end], [-2, -1, 4]);
  });

  test("reads the film end exactly at the span's last second", () => {
    const { motion, read } = countedMotion();
    // 0.2 + (0.9 - 0.2) is 0.8999999999999999, so adding the start back misses 0.9.
    const span = prepareHumanVerdictsSpan(motion, 0.2, 0.9);
    span.bones("a")(span.end);
    assert.deepEqual(read, [0.9]);
  });

  test("prepares the motion's reader once per subject reader, not per read", () => {
    const { motion, prepared, read } = countedMotion();
    const bones = prepareHumanVerdictsSpan(motion, 4, 9).bones("a");
    assert.equal(prepared(), 1);
    for (const t of [0, 1, 2, 3]) bones(t);
    assert.equal(prepared(), 1);
    assert.deepEqual(read, [4, 5, 6, 7]);
  });
});
