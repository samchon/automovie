import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { packAccessors, type IAccessorFixture } from "../../test/ingest/packAccessors";
import { readGltfSkins } from "./readGltfSkins";

/** Joint places and weights of every influence set, four for each vertex. */
interface ITail {
  joints: number[][];
  weights: number[][];
  change?: (attributes: Record<string, number>, node: Record<string, number>) => void;
  storage?: Partial<IAccessorFixture>;
}

interface IRead {
  skins: IAutoMovieGltfInspection.ISkin[];
  findings: IAutoMovieGltfInspection.IFinding[];
}

/** One mesh on a skin of the joints 3, 4 and 5, bound by two nodes. */
function read({ joints, weights, change, storage }: ITail): IRead {
  const vertices: number = weights[0]!.length / 4;
  const attributes: Record<string, number> = { POSITION: 0 };
  const fixtures: IAccessorFixture[] = [
    { type: "VEC3", componentType: 5126, values: new Array<number>(vertices * 3).fill(0) },
  ];
  for (const [set, places] of joints.entries()) {
    attributes[`JOINTS_${set}`] = fixtures.length;
    fixtures.push({ type: "VEC4", componentType: 5121, values: places });
    attributes[`WEIGHTS_${set}`] = fixtures.length;
    fixtures.push({ type: "VEC4", componentType: 5126, values: weights[set]!, ...storage });
  }
  const node: Record<string, number> = { mesh: 0, skin: 0 };
  change?.(attributes, node);
  const findings: IAutoMovieGltfInspection.IFinding[] = [];
  const skins: IAutoMovieGltfInspection.ISkin[] = readGltfSkins(
    {
      format: "gltf",
      document: {},
      nodes: [node, node, {}, {}, {}, {}],
      meshes: [{ primitives: [{ attributes }] }],
      skins: [{ name: "tail", joints: [3, 4, 5] }],
      animations: [],
      parentByIndex: [],
      extensions: [],
      resources: [],
      source: packAccessors(fixtures),
    },
    findings,
  );
  return { skins, findings };
}

describe("readGltfSkins", (): void => {
  test("returns the joints that move a vertex, from every influence set", (): void => {
    const { skins, findings }: IRead = read({
      joints: [[0, 0, 0, 0], [2, 1, 0, 0]],
      weights: [[0, 0, 0, 0], [0.25, 0.75, 0, 0]],
    });
    assert.deepEqual(skins, [{ index: 0, name: "tail", joints: [3, 4, 5], weighted: [4, 5] }]);
    assert.deepEqual(findings, []);
  });

  test("allows a sum that storage explains and reports a larger miss once", (): void => {
    assert.deepEqual(read({ joints: [[0, 1, 0, 0]], weights: [[0.5, 0.5000003, 0, 0]] }).findings, []);
    // 127 + 127 of 255 misses by one step, and two weights allow two.
    assert.deepEqual(
      read({ joints: [[0, 1, 0, 0]], weights: [[127, 127, 0, 0]], storage: { componentType: 5121, normalized: true } }).findings,
      [],
    );
    const { findings }: IRead = read({
      joints: [[0, 1, 0, 0, 0, 1, 0, 0]],
      weights: [[0.5, 0.4375, 0, 0, 0.5, 0.375, 0, 0]],
    });
    assert.deepEqual(findings, [
      { path: "meshes[0].primitives[0] vertex 1", reason: "The skin weights sum to 0.875, not 1." },
    ]);
  });

  test("reports a joint that one vertex names twice, unless one weight is zero", (): void => {
    assert.deepEqual(read({ joints: [[1, 1, 0, 0]], weights: [[0.5, 0.5, 0, 0]] }).findings, [
      { path: "meshes[0].primitives[0] vertex 0", reason: "The vertex names one joint twice, so both weights add up." },
    ]);
    assert.deepEqual(read({ joints: [[1, 1, 0, 0]], weights: [[1, 0, 0, 0]] }).findings, []);
  });

  test("refuses what no skinning can use", (): void => {
    const joints: number[][] = [[0, 0, 0, 0]];
    assert.throws((): unknown => read({ joints: [[3, 0, 0, 0]], weights: [[1, 0, 0, 0]] }), /vertex 0 names joint 3 of a skin with 3/u);
    assert.throws((): unknown => read({ joints, weights: [[2, -1, 0, 0]] }), /vertex 0 has the negative skin weight -1/u);
    assert.throws((): unknown => read({ joints, weights: [[0, 0, 0, 0]] }), /vertex 0 has no skin weight/u);
  });

  test("refuses a missing, unpaired, gapped or miscounted set and other storage", (): void => {
    const joints: number[][] = [[0, 0, 0, 0]];
    const weights: number[][] = [[1, 0, 0, 0]];
    function changed(change: ITail["change"], storage?: ITail["storage"]): () => unknown {
      return (): unknown => read({ joints, weights, change, storage });
    }
    assert.throws(changed((attributes): void => { delete attributes.JOINTS_0; delete attributes.WEIGHTS_0; }), /has no JOINTS_0 and WEIGHTS_0/u);
    assert.throws(changed((attributes): void => { attributes.WEIGHTS_1 = attributes.WEIGHTS_0!; }), /attributes\.JOINTS_1/u);
    assert.throws(changed((attributes): void => {
      attributes.JOINTS_2 = attributes.JOINTS_0!;
      attributes.WEIGHTS_2 = attributes.WEIGHTS_0!;
    }), /attributes\.JOINTS_1/u);
    assert.throws(changed((attributes): void => { attributes.WEIGHTS_0 = 0; }), /WEIGHTS_0 must be a VEC4 accessor/u);
    assert.throws(changed(undefined, { componentType: 5121 }), /WEIGHTS_0 must hold floats or normalized/u);
    assert.throws(changed((attributes): void => { attributes.JOINTS_0 = attributes.WEIGHTS_0!; }), /JOINTS_0 must hold unsigned bytes or shorts/u);
    assert.throws(changed((_attributes, node): void => { delete node.mesh; }), /nodes\[0\] binds a skin without a mesh/u);
  });
});
