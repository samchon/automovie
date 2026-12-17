import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { refineSupportKeys } from "./refineSupportKeys";

interface IKey {
  time: number;
  type: "stop" | "pass";
  posture: { at: number };
}

/**
 * Keys on the curve `y = x²`, displayed by straight chords: a span breaks where
 * the chord leaves the curve by more than `room` at its middle.
 */
function refine(props: {
  keys: readonly IKey[];
  room: number;
  mends?: boolean;
  refuses?: boolean;
  split?: (from: IKey, to: IKey) => number | undefined;
}): { keys: readonly IKey[]; fitted: number } {
  let fitted: number = 0;
  const keys: readonly IKey[] = refineSupportKeys({
    keys: props.keys,
    ...(props.split === undefined ? {} : { split: props.split }),
    play: (keys: readonly IKey[]) =>
      props.refuses === true ? undefined : keys.length,
    fault: (_read, from, to): number | undefined => {
      const off: number = ((to.posture.at - from.posture.at) / 2) ** 2;
      return off > props.room ? off : undefined;
    },
    between: (_read, from, to, time, fault): IKey | undefined => {
      ++fitted;
      assert.ok(fault > props.room);
      return props.mends === false
        ? undefined
        : {
            time,
            type: "pass",
            posture: { at: (from.posture.at + to.posture.at) / 2 },
          };
    },
    alike: () => true,
  });
  return { keys, fitted };
}

const key = (time: number, at: number): IKey => ({
  time,
  type: "stop",
  posture: { at },
});

describe("refineSupportKeys", () => {
  test("leaves a span that holds whole", () => {
    const keys: IKey[] = [key(0, 0), key(1, 1)];
    assert.equal(refine({ keys, room: 0.25 }).keys, keys);
  });

  test("halves a span until every part of it holds", () => {
    const { keys } = refine({ keys: [key(0, 0), key(1, 1)], room: 0.02 });
    assert.deepEqual(
      keys.map(({ time }) => time),
      [0, 0.25, 0.5, 0.75, 1],
    );
  });

  test("fits a repeated span once and places it in each repeat", () => {
    const down: IKey = key(0, 0);
    const up: IKey = key(1, 1);
    const { keys, fitted } = refine({
      keys: [
        down,
        up,
        { ...down, time: 2 },
        { ...up, time: 3 },
      ],
      room: 0.1,
    });
    assert.deepEqual(
      keys.map(({ time }) => time),
      [0, 0.5, 1, 1.5, 2, 2.5, 3],
    );
    assert.equal(keys[5]!.posture, keys[1]!.posture);
    assert.equal(fitted, 2);
  });

  test("keeps a span that nothing mends, and one too short to divide", () => {
    const { keys, fitted } = refine({
      keys: [key(0, 0), key(1, 1), key(1.08, 9)],
      room: 0,
      mends: false,
    });
    assert.equal(keys.length, 3);
    assert.equal(fitted, 1);
  });

  test("divides at the frames the caller names, however short the span", () => {
    // Frames every 0.01 s, far closer than two displayed frames apart.
    const frames: number[] = [0.01, 0.02, 0.03];
    const seen: number[] = [];
    const { keys } = refine({
      keys: [key(0, 0), key(0.04, 1)],
      room: 0.02,
      split: (from, to) => {
        const inside: number[] = frames.filter(
          (time: number): boolean => from.time < time && time < to.time,
        );
        const middle: number = (from.time + to.time) / 2;
        const time: number | undefined = inside.sort(
          (a, b) => Math.abs(a - middle) - Math.abs(b - middle),
        )[0];
        if (time !== undefined) seen.push(time);
        return time;
      },
    });
    // Each named second is kept exactly, not recomputed from a share.
    assert.deepEqual(
      keys.map(({ time }) => time),
      [0, 0.01, 0.02, 0.03, 0.04],
    );
    assert.deepEqual(seen.sort(), frames);
  });

  test("keeps the keys of a motion that is refused", () => {
    const keys: IKey[] = [key(0, 0), key(1, 1)];
    assert.equal(refine({ keys, room: 0, refuses: true }).keys, keys);
  });
});
