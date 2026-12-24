import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { readSkeletonMappings } from "./readSkeletonMappings";

const PATH: string = "extensions.KHR_character_skeleton_mapping.skeletalRigMappings";

function declare(skeletalRigMappings: unknown): Record<string, unknown> {
  return { extensions: { KHR_character_skeleton_mapping: { skeletalRigMappings } } };
}

describe("readSkeletonMappings", (): void => {
  test("returns the joints of any body under the file's own names", (): void => {
    const findings: IAutoMovieGltfInspection.IFinding[] = [];
    assert.deepEqual(
      readSkeletonMappings(
        declare({ horse: { withers: { node: 2 }, pastern_l: { node: 0, name: "p" }, cannon_l: { node: 1 } } }),
        3,
        findings,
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
    assert.deepEqual(findings, []);
  });

  test("reads several vocabularies and lets two joints share a node", (): void => {
    const joints: object = { lead: { node: 0 }, root: { node: 0 } };
    assert.deepEqual(
      readSkeletonMappings(declare({ b: joints, a: joints }), 1, []).map(({ vocabulary, entries }): [string, number] => [vocabulary, entries.length]),
      [["a", 2], ["b", 2]],
    );
  });

  test("maps nothing without the extension", (): void => {
    assert.deepEqual(readSkeletonMappings({}, 1, []), []);
  });

  test("leaves out an entry without a name or a node and names it", (): void => {
    const good: object = { y: { node: 0 } };
    for (const [mappings, path, kept] of [
      [undefined, PATH, 0],
      [{}, PATH, 0],
      [{ a: {}, b: good }, `${PATH}.a`, 1],
      [{ "": good, b: good }, `${PATH}.`, 1],
      [{ b: { x: { node: 1 }, ...good } }, `${PATH}.b.x.node`, 1],
      [{ b: { x: {}, ...good } }, `${PATH}.b.x.node`, 1],
    ] as const) {
      const findings: IAutoMovieGltfInspection.IFinding[] = [];
      assert.deepEqual(
        readSkeletonMappings(declare(mappings), 1, findings),
        kept === 0 ? [] : [{ vocabulary: "b", entries: [{ joint: "y", node: 0 }] }],
      );
      assert.deepEqual(findings.map((finding): string => finding.path), [path]);
    }
  });
});
