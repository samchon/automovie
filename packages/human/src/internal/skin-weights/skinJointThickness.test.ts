import type { IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { skinJointThickness } from "./skinJointThickness";

const still = { x: 0, y: 0, z: 0, w: 1 };

/** A crane along +X: a cab, a boom from 1 m to 3 m, a bucket at its end and a lamp on it. */
const RIG: readonly (readonly [string, string | null, number])[] = [
  ["cab", null, 0],
  ["boom", "cab", 1],
  ["bucket", "boom", 3],
  ["lamp", "boom", 2],
];

function thickness(
  change: Partial<Parameters<typeof skinJointThickness>[0]> = {},
): ReturnType<typeof skinJointThickness> {
  return skinJointThickness({
    rest: RIG.map(([bone, , x]): IAutoMovieResolvedBone => ({
      bone, localRotation: still, worldPosition: { x, y: 0, z: 0 }, worldRotation: still,
    })),
    parents: new Map(RIG.map(([bone, parent]) => [bone, parent])),
    given: new Set(["lamp"]),
    ends: new Map(),
    // The boom is flat: 0.1 m to either side and 0.3 m up and down.
    depth: (_, way) => (Math.abs(way.y) > 0.5 ? 0.3 : 0.1),
    ...change,
  });
}

describe("skinJointThickness", (): void => {
  test("a joint has the mean thickness of the segment that turns there, and the root none", (): void => {
    const joints = thickness();
    const at: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
    assert.equal(joints.length, 1);
    assert.deepEqual(joints[0]!.at, at);
    assert.ok(Math.abs(joints[0]!.radius - 0.2) < 1e-9);
  });

  test("a bone without an end or a rider turns no segment, and one with an end does", (): void => {
    const places = (...given: Parameters<typeof thickness>): number[] => thickness(...given).map(({ at }) => at.x);
    assert.deepEqual(places(), [1]);
    assert.deepEqual(places({ ends: new Map([["bucket", [{ x: 4, y: 0, z: 0 }]]]) }), [1, 3]);
  });

  test("the thickness is measured half way along the segment, and a side without skin counts for none", (): void => {
    const places: number[] = [];
    const joints = thickness({
      depth: ({ x }, way) => {
        places.push(x);
        return way.y < -0.5 ? null : 0.1;
      },
    });
    assert.ok(places.length > 0 && places.every((x) => x === 2));
    assert.ok(Math.abs(joints[0]!.radius - 0.1) < 1e-9);
    assert.equal(thickness({ depth: () => null }).length, 0);
  });
});
