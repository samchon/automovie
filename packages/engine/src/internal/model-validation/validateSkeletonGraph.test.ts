import type { IAutoMovieSkeleton, IAutoMovieViolationAppendSink } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateSkeletonGraph } from "./validateSkeletonGraph";

function check(parents: [string, string | null][]): [unknown, unknown][] {
  const items: [unknown, unknown][] = [];
  const out = { push: (_: unknown, path: unknown, __: unknown, value: unknown): void => void items.push([path, value]) };
  const skeleton = { id: "rig", bones: parents.map(([bone, parent]) => ({ bone, parent })) } as unknown as IAutoMovieSkeleton;
  validateSkeletonGraph(skeleton, "$s", out as unknown as IAutoMovieViolationAppendSink);
  return items;
}

describe("validateSkeletonGraph", (): void => {
  test("one root reaching every bone is valid, in any declaration order", (): void => {
    assert.deepEqual(check([["head", "neck"], ["hips", null], ["spine", "hips"], ["neck", "spine"]]), []);
  });

  test("an undeclared parent is reported, and its bone is unreachable", (): void => {
    assert.deepEqual(check([["hips", null], ["spine", "chest"]]), [
      ["$s.bones[1].parent", "chest"],
      ["$s.bones[1]", "spine"],
    ]);
  });

  test("no root or two roots stops before reachability", (): void => {
    assert.deepEqual(check([["hips", "spine"], ["spine", "hips"]]), [["$s.bones", []]]);
    assert.deepEqual(check([["hips", null], ["head", null]]), [["$s.bones", ["hips", "head"]]]);
  });

  test("a detached cycle beside the root is unreachable", (): void => {
    assert.deepEqual(check([["hips", null], ["leftEye", "rightEye"], ["rightEye", "leftEye"]]), [
      ["$s.bones[1]", "leftEye"],
      ["$s.bones[2]", "rightEye"],
    ]);
  });
});
