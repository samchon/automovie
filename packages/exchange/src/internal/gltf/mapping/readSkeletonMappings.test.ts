import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readSkeletonMappings } from "./readSkeletonMappings";

function declare(skeletalRigMappings: unknown): Record<string, unknown> {
  return { extensions: { KHR_character_skeleton_mapping: { skeletalRigMappings } } };
}

describe("readSkeletonMappings", (): void => {
  test("returns the joints of any body under the file's own names", (): void => {
    assert.deepEqual(
      readSkeletonMappings(
        declare({ horse: { withers: { node: 2 }, pastern_l: { node: 0, name: "p" }, cannon_l: { node: 1 } } }),
        3,
      ),
      [
        {
          vocabulary: "horse",
          entries: [
            { joint: "cannon_l", node: 1 },
            { joint: "pastern_l", node: 0 },
            { joint: "withers", node: 2 },
          ],
        },
      ],
    );
  });

  test("reads several vocabularies and lets two joints share a node", (): void => {
    const joints: object = { lead: { node: 0 }, root: { node: 0 } };
    assert.deepEqual(
      readSkeletonMappings(declare({ b: joints, a: joints }), 1).map(({ vocabulary, entries }): [string, number] => [vocabulary, entries.length]),
      [["a", 2], ["b", 2]],
    );
  });

  test("maps nothing without the extension", (): void => {
    assert.deepEqual(readSkeletonMappings({}, 1), []);
  });

  test("refuses an empty dictionary, an empty name and a missing node", (): void => {
    for (const mappings of [{}, { a: {} }, { "": { x: { node: 0 } } }])
      assert.throws((): unknown => readSkeletonMappings(declare(mappings), 1), /needs at least one entry and no empty name/u);
    assert.throws((): unknown => readSkeletonMappings(declare({ a: { x: { node: 1 } } }), 1), /skeletalRigMappings\.a\.x\.node does not resolve/u);
    assert.throws((): unknown => readSkeletonMappings(declare({ a: { x: {} } }), 1), /skeletalRigMappings\.a\.x\.node does not resolve/u);
  });
});
