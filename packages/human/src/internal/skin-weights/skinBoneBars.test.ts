import type { IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { skinBoneBars } from "./skinBoneBars";

const still = { x: 0, y: 0, z: 0, w: 1 };

/** An arm of a crane along +X: a post, a boom, a bucket and a lamp on the boom. */
const RIG: readonly (readonly [string, string | null, number])[] = [
  ["post", null, 0],
  ["boom", "post", 1],
  ["bucket", "boom", 3],
  ["lamp", "boom", 2],
];

function bars(
  change: Partial<Parameters<typeof skinBoneBars>[0]> = {},
): ReturnType<typeof skinBoneBars> {
  return skinBoneBars({
    rest: RIG.map(([bone, , x]): IAutoMovieResolvedBone => ({
      bone, localRotation: still, worldPosition: { x, y: 0, z: 0 }, worldRotation: still,
    })),
    parents: new Map(RIG.map(([bone, parent]) => [bone, parent])),
    given: new Map([["lamp", "post"]]),
    ends: new Map(),
    depth: () => 0.4,
    ...change,
  });
}

/** The far ends of the pieces of a bone, on the way from its joint. */
function ends(of: readonly (readonly [IAutoMovieVector3, IAutoMovieVector3])[], from: number): number[][] {
  return of.map(([start, { x, y, z }]) => {
    assert.deepEqual(start, { x: from, y: 0, z: 0 });
    return [x, y, z];
  });
}

describe("skinBoneBars", (): void => {
  test("a bone runs to the joint that rides it and stops just before it", (): void => {
    const laid = bars();
    const [[post]] = [ends(laid.get("post")!, 0)] as [[number[]]];
    assert.ok(post[0]! > 0.98 && post[0]! < 1);
    // The lamp has a law of its own, so the boom runs to the bucket alone.
    const boom = ends(laid.get("boom")!, 1);
    assert.equal(boom.length, 1);
    assert.ok(boom[0]![0]! > 2.97 && boom[0]![0]! < 3);
    assert.equal(laid.has("lamp"), false);
  });

  test("a bone that none rides reaches half way to the skin, but not back", (): void => {
    const reached = ends(bars().get("bucket")!, 3).map((end) => end.map((x) => Math.round(1000 * x) / 1000));
    assert.deepEqual(reached.sort(), [[3, -0.2, 0], [3, 0, -0.2], [3, 0, 0.2], [3, 0.2, 0], [3.2, 0, 0]].sort());
  });

  test("a stated end is a piece of its bone, or of the bone that takes its heat", (): void => {
    const end = { x: 2, y: -0.5, z: 0 };
    assert.deepEqual(bars({ ends: new Map([["lamp", [end]]]) }).get("post")!.at(-1), [{ x: 2, y: 0, z: 0 }, end]);
    // The way is all that the bucket lays, through each of its points.
    const knee = { x: 3, y: -0.5, z: 0 };
    assert.deepEqual(
      bars({ ends: new Map([["bucket", [knee, end]]]) }).get("bucket"),
      [[{ x: 3, y: 0, z: 0 }, knee], [knee, end]],
    );
  });

  test("a stated branch adds independent straight pieces to its bone", (): void => {
    const leftRib: readonly [IAutoMovieVector3, IAutoMovieVector3] = [
      { x: 0.5, y: 0, z: 0 },
      { x: 0.5, y: 0, z: -0.2 },
    ];
    const rightRib: readonly [IAutoMovieVector3, IAutoMovieVector3] = [
      { x: 0.5, y: 0, z: 0 },
      { x: 0.5, y: 0, z: 0.2 },
    ];
    const laid = bars({ branches: new Map([["post", [leftRib, rightRib]]]) });
    assert.deepEqual(laid.get("post")!.slice(-2), [leftRib, rightRib]);
  });

  test("a bone that no way leads to the skin pulls from its joint", (): void => {
    const joint = { x: 3, y: 0, z: 0 };
    assert.deepEqual(bars({ depth: () => null }).get("bucket"), [[joint, joint]]);
  });
});
