import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { readGltfNodes } from "./readGltfNodes";

interface IRead {
  nodes: IAutoMovieGltfInspection.INode[];
  findings: IAutoMovieGltfInspection.IFinding[];
}

function read(values: unknown[], parents: (number | undefined)[] = []): IRead {
  const findings: IAutoMovieGltfInspection.IFinding[] = [];
  return { nodes: readGltfNodes(values, parents, findings), findings };
}

describe("readGltfNodes", (): void => {
  test("gives defaults and unit rotations without composing a parent", (): void => {
    const { nodes, findings }: IRead = read(
      [{ name: "", translation: [1, 2, 3], rotation: [0, 1.005, 0, 0], scale: [2, 3, 4] }, { name: "withers" }],
      [1, undefined],
    );
    assert.deepEqual(findings, []);
    assert.deepEqual(nodes, [
      {
        id: "node_0",
        index: 0,
        name: null,
        parent: "node_1",
        transform: {
          translation: { x: 1, y: 2, z: 3 },
          rotation: { x: 0, y: 1, z: 0, w: 0 },
          scale: { x: 2, y: 3, z: 4 },
        },
        matrix: null,
      },
      {
        id: "node_1",
        index: 1,
        name: "withers",
        parent: null,
        transform: {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
        matrix: null,
      },
    ]);
  });

  test("keeps a mirrored and a flattened scale as written", (): void => {
    for (const scale of [[-1, 1, 1], [1, 0, 1]]) {
      const { nodes, findings }: IRead = read([{ scale }]);
      const { x, y, z } = nodes[0]!.transform.scale;
      assert.deepEqual([x, y, z], scale);
      assert.deepEqual(findings, []);
    }
  });

  test("divides a rotation that is no unit quaternion and says so", (): void => {
    const { nodes, findings }: IRead = read([{ rotation: [0, 0, 0, 0.5] }]);
    assert.deepEqual(nodes[0]!.transform.rotation, { x: 0, y: 0, z: 0, w: 1 });
    assert.deepEqual(findings, [
      { path: "nodes[0].rotation", reason: "The quaternion has the length 0.5 and was divided by it." },
    ]);
    assert.throws((): unknown => read([{ rotation: [0, 0, 0, 0] }]), /nodes\[0\]\.rotation has the length 0/u);
  });

  test("splits a matrix and keeps one that has a shear", (): void => {
    const { nodes, findings }: IRead = read([
      { matrix: [2, 0, 0, 0, 0, 3, 0, 0, 0, 0, 4, 0, 5, 6, 7, 1] },
      { matrix: [1, 0, 0, 0, 1, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] },
    ]);
    assert.deepEqual(nodes[0]!.transform, {
      translation: { x: 5, y: 6, z: 7 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 2, y: 3, z: 4 },
    });
    assert.equal(nodes[0]!.matrix, null);
    assert.deepEqual(nodes[1]!.matrix, [1, 0, 0, 0, 1, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    assert.deepEqual(findings.map(({ path }): string => path), ["nodes[1].matrix"]);
  });

  test("refuses a matrix beside parts, a wrong length and a name that is no string", (): void => {
    assert.throws((): unknown => read([{ matrix: [], scale: [1, 1, 1] }]), /declares both a matrix/u);
    assert.throws((): unknown => read([{ matrix: [1] }]), { message: "nodes[0].matrix must contain exactly 16 numbers." });
    assert.throws((): unknown => read([{ translation: [0, 0] }]), { message: "nodes[0].translation must contain exactly 3 numbers." });
    assert.throws((): unknown => read([{}, { name: 4 }]), { message: "nodes[1].name must be a string." });
  });
});
