import type { IAutoMoviePhysicalShapeBounds } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import type { IPhysicalSettlingBox } from "./IPhysicalSettlingBox";
import { preparePhysicalSettlingOverlaps } from "./preparePhysicalSettlingOverlaps";

type Bounds = IAutoMoviePhysicalShapeBounds.IResult;

/** `count` boxes of 0.3 m on a jittered 4 × 4 grid layer stack, frame `frame` of a slow drift. */
function scene(count: number, frame: number): IPhysicalSettlingBox[] {
  return Array.from({ length: count }, (_, i: number): IPhysicalSettlingBox => {
    const x: number = 0.25 * (i % 4) + 0.02 * Math.sin(i + frame);
    const y: number = 0.25 * (Math.floor(i / 4) % 4) + 0.02 * Math.cos(2 * i - frame);
    const z: number = 0.4 * Math.floor(i / 16) + 0.01 * frame * Math.sin(3 * i);
    return {
      owner: i % 5 === 0 ? -1 : Math.floor(i / 3),
      box: { min: { x, y, z }, max: { x: x + 0.3, y: y + 0.3, z: z + 0.3 } },
    };
  });
}

/** Every pair whose boxes overlap on all three axes, touching included, ascending. */
function reference(boxes: readonly IPhysicalSettlingBox[]): [number, number][] {
  const meet = (a: Bounds, b: Bounds): boolean =>
    a.min.x <= b.max.x && b.min.x <= a.max.x &&
    a.min.y <= b.max.y && b.min.y <= a.max.y &&
    a.min.z <= b.max.z && b.min.z <= a.max.z;
  const pairs: [number, number][] = [];
  for (let i: number = 0; i < boxes.length; ++i)
    for (let j: number = i + 1; j < boxes.length; ++j)
      if (meet(boxes[i]!.box, boxes[j]!.box)) pairs.push([i, j]);
  return pairs;
}

function ascending(pairs: readonly [number, number][]): [number, number][] {
  return [...pairs].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
}

/** Count every read of a box's `min` or `max`. */
function counted(boxes: readonly IPhysicalSettlingBox[]): { boxes: IPhysicalSettlingBox[]; reads: () => number } {
  let reads: number = 0;
  return {
    boxes: boxes.map(({ owner, box }) => ({
      owner,
      box: {
        get min() {
          ++reads;
          return box.min;
        },
        get max() {
          ++reads;
          return box.max;
        },
      },
    })),
    reads: () => reads,
  };
}

describe("preparePhysicalSettlingOverlaps", () => {
  it("lists exactly the overlapping pairs, lesser index first, frame after frame and across a size change", () => {
    const overlaps = preparePhysicalSettlingOverlaps();
    let found: number = 0;
    for (const [frame, count] of [[0, 48], [1, 48], [2, 48], [3, 31], [4, 31], [5, 48]] as const) {
      const boxes: IPhysicalSettlingBox[] = scene(count, frame);
      const pairs: [number, number][] = overlaps(boxes);
      assert.ok(pairs.every(([i, j]) => i < j), `frame ${frame}`);
      assert.deepStrictEqual(ascending(pairs), reference(boxes), `frame ${frame}`);
      found += pairs.length;
    }
    assert.ok(found > 0);
  });

  it("reads each box's bounds once per read, however many boxes, and none for an empty scene", () => {
    for (const count of [16, 64]) {
      const overlaps = preparePhysicalSettlingOverlaps();
      overlaps(scene(count, 0));
      const { boxes, reads } = counted(scene(count, 1));
      overlaps(boxes);
      assert.equal(reads(), 2 * count, `${count} boxes`);
    }
    assert.deepStrictEqual(preparePhysicalSettlingOverlaps()([]), []);
  });
});
