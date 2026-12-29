import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import { encodeGlbFixture } from "../test/ingest/encodeGlbFixture";
import { inspectGltfBytes } from "./inspectGltfBytes";

type Document = Record<string, unknown>;

/** Three FLOAT VEC3 positions of one triangle. */
const POSITIONS: Uint8Array = new Uint8Array(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]).buffer);

function dataUri(bytes: Uint8Array): string {
  return `data:application/octet-stream;base64,${btoa(String.fromCharCode(...bytes))}`;
}

/** A one-node, one-triangle glTF document whose buffer is a data URI. */
function triangle(changes: Document = {}): Document {
  return {
    asset: { version: "2.0" },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
    buffers: [{ uri: dataUri(POSITIONS), byteLength: POSITIONS.length }],
    bufferViews: [{ buffer: 0, byteLength: POSITIONS.length }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: "VEC3" }],
    ...changes,
  };
}

/**
 * The triangle on a skin of node 1 and of node 2, which carries every weight, and
 * a clip that moves node 1.
 */
function rigged(changes: Document = {}): Document {
  const payload: Uint8Array = new Uint8Array(128);
  payload.set(POSITIONS);
  payload.set([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 36);
  payload.set(new Uint8Array(new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]).buffer), 48);
  payload.set(new Uint8Array(new Float32Array([0, 1, 0, 0, 0, 0, 1, 0]).buffer), 96);
  return triangle({
    scenes: [{ nodes: [0, 1] }],
    nodes: [{ mesh: 0, skin: 0 }, { name: "tail_1", children: [2] }, { name: "tail_2" }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, JOINTS_0: 1, WEIGHTS_0: 2 } }] }],
    skins: [{ joints: [1, 2] }],
    buffers: [{ uri: dataUri(payload), byteLength: payload.length }],
    bufferViews: [
      { buffer: 0, byteLength: 36 },
      { buffer: 0, byteOffset: 36, byteLength: 12 },
      { buffer: 0, byteOffset: 48, byteLength: 48 },
      { buffer: 0, byteOffset: 96, byteLength: 8 },
      { buffer: 0, byteOffset: 104, byteLength: 24 },
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: 3, type: "VEC3" },
      { bufferView: 1, componentType: 5121, count: 3, type: "VEC4" },
      { bufferView: 2, componentType: 5126, count: 3, type: "VEC4" },
      { bufferView: 3, componentType: 5126, count: 2, type: "SCALAR" },
      { bufferView: 4, componentType: 5126, count: 2, type: "VEC3" },
    ],
    animations: [{ samplers: [{ input: 3, output: 4 }], channels: [{ sampler: 0, target: { node: 1, path: "translation" } }] }],
    ...changes,
  });
}

function inspect(
  document: Document,
  resolveResource?: (uri: string) => Uint8Array | null,
): IAutoMovieGltfInspection {
  return inspectGltfBytes(new TextEncoder().encode(JSON.stringify(document)), resolveResource);
}

describe("inspectGltfBytes", (): void => {
  test("reports a plain model's counts and sorted extensions and no other part", (): void => {
    const inspection: IAutoMovieGltfInspection = inspect(
      triangle({ extensionsUsed: ["KHR_b"], extensions: { A_ext: {}, KHR_b: {} } }),
    );
    assert.deepEqual(
      { ...inspection, nodes: inspection.nodes.length },
      {
        format: "gltf",
        counts: { nodes: 1, meshes: 1, skins: 0, animations: 0 },
        extensions: ["A_ext", "KHR_b"],
        resources: [],
        nodes: 1,
        skins: [],
        mappings: [],
        takes: [],
        findings: [],
      },
    );
  });

  test("reads the skin and the clip of one file together, from JSON and from GLB", (): void => {
    for (const inspection of [inspect(rigged()), inspectGltfBytes(encodeGlbFixture(JSON.stringify(rigged())))]) {
      assert.deepEqual(inspection.skins, [{ index: 0, name: null, joints: [1, 2], weighted: [2] }]);
      assert.deepEqual(inspection.takes[0]!.tracks[0]!.values, [0, 0, 0, 0, 1, 0]);
      assert.deepEqual(inspection.mappings, []);
      assert.deepEqual(inspection.findings, []);
    }
    assert.equal(inspectGltfBytes(encodeGlbFixture(JSON.stringify(rigged()))).format, "glb");
  });

  test("accepts a file without a mesh, a skin or an animation", (): void => {
    assert.deepEqual(inspect({ asset: { version: "2.0" } }).counts, { nodes: 0, meshes: 0, skins: 0, animations: 0 });
  });

  test("returns a declared joint map and derives none from names", (): void => {
    const extensions: Document = {
      KHR_character_skeleton_mapping: { skeletalRigMappings: { cat: { tailBase: { node: 1 } } } },
    };
    assert.deepEqual(inspect(rigged({ extensions })).mappings, [
      { vocabulary: "cat", entries: [{ joint: "tailBase", node: 1 }] },
    ]);
    assert.deepEqual(inspect(rigged({ nodes: [{ mesh: 0, skin: 0 }, { name: "Hips", children: [2] }, { name: "Spine" }] })).mappings, []);
  });

  test("returns the bones that a VRM humanoid declares and names the missing ones", (): void => {
    const { mappings, findings }: IAutoMovieGltfInspection = inspect(
      rigged({ extensions: { VRMC_vrm: { specVersion: "1.0", humanoid: { humanBones: { hips: { node: 1 } } } } } }),
    );
    assert.deepEqual(mappings, [{ vocabulary: "vrm", entries: [{ joint: "hips", node: 1 }] }]);
    assert.equal(findings.length, 1);
    assert.match(findings[0]!.reason, /missing: .*head/u);
  });

  test("reads every sound part of a file with a broken one", (): void => {
    const { skins, takes, findings }: IAutoMovieGltfInspection = inspect(rigged({ skins: [{ joints: [1, 9] }] }));
    // Every vertex follows the second joint, which is no node.
    assert.deepEqual(skins, [{ index: 0, name: null, joints: [1], weighted: [] }]);
    assert.equal(takes[0]!.tracks.length, 1);
    assert.deepEqual(findings.map(({ path }): string => path), ["skins[0].joints[1]", "meshes[0].primitives[0] vertex 0"]);
  });

  // VRM 0.0 README: "Model faces towards -Z direction"; tpose.md of VRM 1.0: toward +Z, as in glTF.
  test("turns a VRM 0.x model to +Z and leaves VRM 1.0 as it stands", (): void => {
    const parents: Readonly<Record<string, string | null>> = {
      hips: null, spine: "hips", chest: "spine", head: "chest",
      leftUpperArm: "chest", leftLowerArm: "leftUpperArm", leftHand: "leftLowerArm",
      rightUpperArm: "chest", rightLowerArm: "rightUpperArm", rightHand: "rightLowerArm",
      leftUpperLeg: "hips", leftLowerLeg: "leftUpperLeg", leftFoot: "leftLowerLeg",
      rightUpperLeg: "hips", rightLowerLeg: "rightUpperLeg", rightFoot: "rightLowerLeg",
    };
    const bones: string[] = Object.keys(parents);
    function humanoid(extensions: Document): IAutoMovieGltfInspection {
      return inspect({ asset: { version: "2.0" }, extensions, nodes: bones.map((bone: string): Document => {
        const children: number[] = bones.flatMap((child: string, index: number): number[] => parents[child] === bone ? [index] : []);
        return { translation: [1, 2, 3], ...(children.length === 0 ? {} : { children }) };
      }) });
    }
    /** Places of the hips, which are the root, and of the spine below them. */
    function places({ nodes }: IAutoMovieGltfInspection): number[][] {
      return nodes.slice(0, 2).map(({ transform: { translation: { x, y, z } } }): number[] => [x, y, z]);
    }
    const VRM: Document = { specVersion: "0.0", humanoid: { humanBones: bones.map((bone: string, node: number): Document => ({ bone, node })) } };
    const VRMC_vrm: Document = { specVersion: "1.0", humanoid: {
      humanBones: Object.fromEntries(bones.map((bone: string, node: number): [string, Document] => [bone, { node }])),
    } };
    const older: IAutoMovieGltfInspection = humanoid({ VRM });
    assert.deepEqual(places(older), [[-1, 2, -3], [1, 2, 3]]);
    assert.deepEqual(older.findings.map(({ path }) => path), ["extensions.VRM"]);
    // A file with both forms is read as VRM 1.0.
    for (const extensions of [{ VRMC_vrm }, { VRM, VRMC_vrm }]) {
      assert.deepEqual(places(humanoid(extensions)), [[1, 2, 3], [1, 2, 3]]);
      assert.deepEqual(humanoid(extensions).findings, []);
    }
    // The name of the extension states the facing, and a missing or unknown version is named.
    const silent: IAutoMovieGltfInspection = humanoid({ VRM: { humanoid: VRM.humanoid } });
    assert.deepEqual(places(silent)[0], [-1, 2, -3]);
    assert.deepEqual(silent.findings.map(({ path }) => path), ["extensions.VRM.specVersion", "extensions.VRM"]);
    const later: IAutoMovieGltfInspection = humanoid({ VRMC_vrm: { ...VRMC_vrm, specVersion: "2.0" } });
    assert.deepEqual(places(later)[0], [1, 2, 3]);
    assert.match(later.findings[0]!.reason, /unknown version "2\.0"/u);
  });

  test("lists a resolved sidecar buffer as a resource", (): void => {
    const document: Document = triangle({ buffers: [{ uri: "chair.bin", byteLength: POSITIONS.length }] });
    assert.deepEqual(
      inspect(document, (uri: string): Uint8Array | null => (uri === "chair.bin" ? POSITIONS : null)).resources,
      [{ uri: "chair.bin", kind: "buffer", byteLength: POSITIONS.length }],
    );
    assert.deepEqual(places(document), ["buffers[0].uri", POSITION]);
  });

  test("refuses glTF 1.x and reads any other version as 2.0", (): void => {
    assert.throws((): unknown => inspect(triangle({ asset: { version: "1.0" } })), /^Error: The file is glTF 1\.0/u);
    for (const asset of [{ version: "2.1" }, { version: 2 }, {}, undefined])
      assert.deepEqual(places(triangle({ asset })), ["asset.version"]);
  });

  /** Where the one primitive of the triangle names its points. */
  const POSITION: string = "meshes[0].primitives[0].attributes.POSITION";

  /** Reads a document whole and returns the places of its findings. */
  function places(document: Document): string[] {
    const { counts, findings }: IAutoMovieGltfInspection = inspect(document);
    assert.equal(counts.nodes, (document.nodes as unknown[]).length);
    return findings.map(({ path }): string => path);
  }

  test("names scene roots that repeat, have a parent or are absent", (): void => {
    assert.deepEqual(places(triangle({ scenes: [{ nodes: [0, 0] }] })), ["scenes[0].nodes[1]"]);
    assert.deepEqual(places(triangle({ nodes: [{ children: [1] }, { mesh: 0 }], scenes: [{ nodes: [1] }] })), ["scenes[0].nodes[0]"]);
    assert.deepEqual(places(triangle({ scenes: [{ nodes: [3] }] })), ["scenes[0].nodes[0]"]);
    // Separate scenes may share a root.
    assert.deepEqual(places(triangle({ scenes: [{ nodes: [0] }, { nodes: [0] }], scene: 1 })), []);
  });

  test("ignores a child index outside the node inventory", (): void => {
    for (const child of [1, -1, 0.5])
      assert.deepEqual(places(triangle({ nodes: [{ mesh: 0, children: [child] }] })), ["nodes[0].children[0]"]);
  });

  test("admits a root-less scene and an unselected scene library, and names a selected scene that is absent", (): void => {
    assert.deepEqual(places(triangle({ scenes: [{}] })), []);
    for (const scenes of [undefined, []]) {
      assert.deepEqual(places(triangle({ scene: undefined, scenes })), []);
      assert.deepEqual(places(triangle({ scene: 0, scenes })), ["scene"]);
    }
  });

  test("names malformed buffers, meshes, skins, views and accessors with what is lost by them", (): void => {
    const accessor: Document = { bufferView: 0, componentType: 5126, count: 3, type: "VEC3" };
    for (const [changes, paths] of [
      [{ buffers: [{ byteLength: POSITIONS.length }] }, ["buffers[0].uri", POSITION]],
      [{ meshes: [{ primitives: [] }] }, ["meshes[0].primitives"]],
      [{ meshes: [{ primitives: [{ attributes: {} }] }] }, [POSITION]],
      [{ skins: [{ joints: [] }] }, ["skins[0].joints"]],
      // Six bytes cannot part elements of twelve.
      [
        { bufferViews: [{ buffer: 0, byteLength: POSITIONS.length, byteStride: 6 }] },
        ["bufferViews[0].byteStride", "accessors[0]", POSITION],
      ],
      [{ accessors: [{ ...accessor, componentType: 5124 }] }, ["accessors[0]", POSITION]],
      [{ accessors: [{ ...accessor, type: "VEC5" }] }, ["accessors[0]", POSITION]],
      [{ accessors: [{ ...accessor, count: 4 }] }, ["accessors[0]", POSITION]],
      [{ images: [{ uri: "gone.png" }, { bufferView: 7 }] }, ["images[0].uri", "images[1].bufferView"]],
      [{ extensions: { A_ext: 1 } }, ["extensions.A_ext"]],
      [{ nodes: [{ mesh: 4 }] }, ["nodes[0].mesh"]],
    ] as const)
      assert.deepEqual(places(triangle(changes)), paths);
  });
});
