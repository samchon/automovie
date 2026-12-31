import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { packAccessors } from "../../test/ingest/packAccessors";
import { readGltfSkins } from "./readGltfSkins";

/** Joint places and weights of every influence set, four for each vertex. */
interface ITail {
  joints: number[][];
  weights: number[][];
  change?: (attributes: Record<string, number>, node: Record<string, number>) => void;
  storage?: Partial<packAccessors.IAccessorFixture>;
  /** Extensions of the one primitive. */
  extensions?: Record<string, unknown>;
  /** Attribute whose accessor has no buffer view, as a compressed one. */
  compressed?: string;
}

interface IRead {
  skins: IAutoMovieGltfInspection.ISkin[];
  findings: IAutoMovieGltfInspection.IFinding[];
}

/** One mesh on a skin of the joints 3, 4 and 5, bound by two nodes. */
function read({ joints, weights, change, storage, extensions, compressed }: ITail): IRead {
  const vertices: number = weights[0]!.length / 4;
  const attributes: Record<string, number> = { POSITION: 0 };
  const fixtures: packAccessors.IAccessorFixture[] = [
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
  const source: ReturnType<typeof packAccessors> = packAccessors(fixtures);
  if (compressed !== undefined)
    delete (source.accessors[attributes[compressed]!] as Record<string, unknown>).bufferView;
  const findings: IAutoMovieGltfInspection.IFinding[] = [];
  const skins: IAutoMovieGltfInspection.ISkin[] = readGltfSkins(
    {
      format: "gltf",
      document: {},
      nodes: [node, node, {}, {}, {}, {}],
      meshes: [{ primitives: [{ attributes, extensions }] }],
      skins: [{ name: "tail", joints: [3, 4, 5] }],
      animations: [],
      parentByIndex: [],
      extensions: [],
      resources: [],
      source,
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
      { path: "meshes[0].primitives[0] vertex 0", reason: "The vertex has one joint twice, so both weights add up." },
    ]);
    assert.deepEqual(read({ joints: [[1, 1, 0, 0]], weights: [[1, 0, 0, 0]] }).findings, []);
  });

  test("leaves out an influence that no skinning can use and counts its vertices", (): void => {
    const vertex: string = "meshes[0].primitives[0] vertex";
    for (const [tail, weighted, path, reason] of [
      [{ joints: [[3, 1, 0, 0]], weights: [[0.5, 0.5, 0, 0]] }, [4], `${vertex} 0`, /^The vertex has a joint that the skin does not have/u],
      [{ joints: [[0, 1, 0, 0]], weights: [[2, -1, 0, 0]] }, [3], `${vertex} 0`, /weight that is not positive/u],
      [{ joints: [[0, 0, 0, 0]], weights: [[0, 0, 0, 0]] }, [], `${vertex} 0`, /no skin weight and stays/u],
      [
        { joints: [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]], weights: [[1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]] },
        [3],
        `${vertex} 1`,
        /^2 vertices have, this one first, no skin weight/u,
      ],
    ] as const) {
      const { skins, findings }: IRead = read(structuredClone(tail) as unknown as ITail);
      assert.deepEqual(skins[0]!.weighted, weighted);
      assert.deepEqual(findings.map((finding): string => finding.path), [path]);
      assert.match(findings[0]!.reason, reason);
    }
  });

  test("reads the fallback bytes beside Draco and reports influences that only Draco holds", (): void => {
    const extensions: Record<string, unknown> = { KHR_draco_mesh_compression: {} };
    const tail: ITail = { joints: [[1, 0, 0, 0]], weights: [[1, 0, 0, 0]], extensions };
    const fallback: IRead = read(tail);
    assert.deepEqual(fallback.skins[0]!.weighted, [4]);
    assert.deepEqual(fallback.findings, []);
    for (const compressed of ["JOINTS_0", "WEIGHTS_0"]) {
      const { skins, findings }: IRead = read({ ...tail, compressed });
      assert.deepEqual(skins[0]!.joints, [3, 4, 5]);
      assert.deepEqual(skins[0]!.weighted, []);
      assert.deepEqual(findings, [
        {
          path: "meshes[0].primitives[0]",
          reason: "KHR_draco_mesh_compression holds the influences. No weight of the primitive was read.",
        },
      ]);
    }
  });

  test("reads no weight from a missing, unpaired, gapped or miscounted set and other storage", (): void => {
    const joints: number[][] = [[0, 0, 0, 0]];
    const weights: number[][] = [[1, 0, 0, 0]];
    function check(paths: string[], reason: RegExp, change: ITail["change"], storage?: ITail["storage"]): void {
      const { skins, findings }: IRead = read({ joints, weights, change, storage });
      assert.deepEqual(skins, [{ index: 0, name: "tail", joints: [3, 4, 5], weighted: [] }]);
      assert.deepEqual(findings.map(({ path }): string => path), paths);
      assert.match(findings[0]!.reason, reason);
    }
    const place: string = "meshes[0].primitives[0]";
    check([place], /has no JOINTS_0 and WEIGHTS_0/u, (attributes): void => { delete attributes.JOINTS_0; delete attributes.WEIGHTS_0; });
    check([`${place}.attributes.JOINTS_1`], /missing/u, (attributes): void => { attributes.WEIGHTS_1 = attributes.WEIGHTS_0!; });
    check([`${place}.attributes.JOINTS_1`], /missing/u, (attributes): void => {
      attributes.JOINTS_2 = attributes.JOINTS_0!;
      attributes.WEIGHTS_2 = attributes.WEIGHTS_0!;
    });
    check([`${place}.attributes.WEIGHTS_0`], /VEC4 accessor/u, (attributes): void => { attributes.WEIGHTS_0 = 0; });
    check([`${place}.attributes.WEIGHTS_0`], /floats or normalized/u, undefined, { componentType: 5121 });
    check([`${place}.attributes.JOINTS_0`], /unsigned bytes or shorts/u, (attributes): void => { attributes.JOINTS_0 = attributes.WEIGHTS_0!; });
    check(["nodes[0].skin", "nodes[1].skin"], /without a mesh/u, (_attributes, node): void => { delete node.mesh; });
  });
});
