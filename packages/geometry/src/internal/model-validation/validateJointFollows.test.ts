import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointFollow,
  IAutoMovieSkeleton,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { validateJointFollows } from "./validateJointFollows";

const CHAIN: AutoMovieHumanoidBone[] = [
  "upperChest",
  "leftShoulder",
  "leftUpperArm",
  "leftLowerArm",
];
const bones: IAutoMovieSkeleton["bones"] = CHAIN.map((bone, i) => ({
  bone,
  parent: CHAIN[i - 1] ?? null,
  rest: {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  },
  constraint: null,
}));

const FOLLOW: IAutoMovieJointFollow = {
  bone: "leftShoulder", axis: "abduction", of: "leftUpperArm", toward: "leftLowerArm",
  from: { x: 0, y: -1, z: 0 }, after: 30, share: 0.2, ease: 10,
};

function paths(over: Partial<IAutoMovieJointFollow>): unknown[] {
  const output: unknown[] = [];
  validateJointFollows(
    { bones, follows: [{ ...FOLLOW, ...over }] },
    "$s",
    {
      push: (_: unknown, path: unknown): void => void output.push(path),
    } as unknown as IAutoMovieViolationAppendSink,
  );
  return output;
}

describe("validateJointFollows", (): void => {
  test("admits a segment carried by the joint", (): void => {
    assert.deepEqual(paths({}), []);
  });

  test("reports each part that cannot be read", (): void => {
    assert.deepEqual(paths({ bone: "upperChest" }), ["$s.follows[0].of"]);
    assert.deepEqual(paths({ toward: "leftHand" }), ["$s.follows[0].toward"]);
    assert.deepEqual(paths({ from: { x: 0, y: 0, z: 0 } }), ["$s.follows[0].from"]);
    assert.deepEqual(paths({ after: -1 }), ["$s.follows[0].after"]);
    assert.deepEqual(paths({ share: NaN }), ["$s.follows[0].share"]);
    assert.deepEqual(paths({ ease: 0 }), ["$s.follows[0].ease"]);
  });
});
