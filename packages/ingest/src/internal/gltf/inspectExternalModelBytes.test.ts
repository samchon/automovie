import type { IAutoMovieExternalModelInspection } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { inspectExternalModelBytes } from "./inspectExternalModelBytes";

type Props = IAutoMovieExternalModelInspection.IProps;
type Document = Record<string, unknown>;

/** Three FLOAT VEC3 positions of one triangle. */
const POSITIONS: Uint8Array = new Uint8Array(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]).buffer);

/** A one-node, one-triangle glTF document whose buffer is a data URI. */
function triangle(changes: Document = {}): Document {
  return {
    asset: { version: "2.0" },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
    buffers: [
      {
        uri: `data:application/octet-stream;base64,${btoa(String.fromCharCode(...POSITIONS))}`,
        byteLength: POSITIONS.length,
      },
    ],
    bufferViews: [{ buffer: 0, byteLength: POSITIONS.length }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: "VEC3" }],
    ...changes,
  };
}

function inspect(document: Document, props: Partial<Props> = {}): IAutoMovieExternalModelInspection {
  return inspectExternalModelBytes({
    path: "assets/chair.gltf",
    bytes: new TextEncoder().encode(JSON.stringify(document)),
    profile: "gltf-static-v1",
    ...props,
  });
}

describe("inspectExternalModelBytes", (): void => {
  test("reports a static model's counts, sorted extensions and no resources", (): void => {
    assert.deepEqual(
      inspect(triangle({ extensionsUsed: ["KHR_b"], extensions: { A_ext: {}, KHR_b: {} } })),
      {
        profile: "gltf-static-v1",
        format: "gltf",
        version: "2.0",
        counts: { nodes: 1, meshes: 1, skins: 0, animations: 0 },
        extensions: ["A_ext", "KHR_b"],
        resources: [],
        humanoidBones: [],
      },
    );
  });

  test("lists a resolved sidecar buffer as a resource and reports declared VRM metadata as the format", (): void => {
    const document: Document = triangle({
      buffers: [{ uri: "chair.bin", byteLength: POSITIONS.length }],
      extensionsUsed: ["VRM"],
    });
    const inspection: IAutoMovieExternalModelInspection = inspect(document, {
      resolveResource: (uri: string): Uint8Array | null => (uri === "chair.bin" ? POSITIONS : null),
    });
    assert.deepEqual(inspection.resources, [{ uri: "chair.bin", kind: "buffer", byteLength: POSITIONS.length }]);
    assert.equal(inspection.format, "vrm");
  });

  test("refuses an unsupported profile, container or asset version", (): void => {
    assert.throws(() => inspect(triangle(), { profile: "fbx" as Props["profile"] }), {
      message: 'Unsupported external-model ingest profile "fbx".',
    });
    assert.throws(() => inspect(triangle(), { path: "chair.fbx" }), {
      message: 'External model "chair.fbx" must end in .gltf, .glb, or .vrm.',
    });
    assert.throws(() => inspect(triangle({ asset: { version: "1.0" } })), {
      message: 'External models must declare glTF asset.version "2.0".',
    });
  });

  test("refuses scene roots that repeat or have a parent", (): void => {
    assert.throws(() => inspect(triangle({ scenes: [{ nodes: [0, 0] }] })), {
      message: "scenes[0].nodes[1] repeats root node 0.",
    });
    assert.throws(() => inspect(triangle({ nodes: [{ children: [1] }, { mesh: 0 }], scenes: [{ nodes: [1] }] })), {
      message: "scenes[0].nodes[0] references non-root node 1.",
    });
    assert.throws(() => inspect(triangle({ scene: 1 })), {
      message: "scene does not resolve inside its declared inventory.",
    });
  });

  test("refuses malformed buffers, meshes, skins, views and accessors by path", (): void => {
    const accessor = { bufferView: 0, componentType: 5126, count: 3, type: "VEC3" };
    for (const [changes, message] of [
      [{ buffers: [{ byteLength: POSITIONS.length }] }, "buffers[0].uri is required by a JSON glTF container."],
      [{ meshes: [{ primitives: [] }] }, "meshes[0] has no render primitive."],
      [{ meshes: [{ primitives: [{ attributes: {} }] }] }, "meshes[0].primitives[0].attributes.POSITION does not resolve inside its declared inventory."],
      [{ skins: [{ joints: [] }] }, "skins[0] has no joints."],
      [
        { bufferViews: [{ buffer: 0, byteLength: POSITIONS.length, byteStride: 6 }] },
        "bufferViews[0].byteStride must be a 4-byte-aligned integer from 4 through 252.",
      ],
      [{ accessors: [{ ...accessor, componentType: 5124 }] }, "accessors[0] has an unsupported componentType or shape."],
      [{ accessors: [{ ...accessor, type: "VEC5" }] }, "accessors[0] has an unsupported componentType or shape."],
      [{ accessors: [{ ...accessor, count: 4 }] }, "accessors[0] requires 48 bytes inside a bufferView of 36 bytes."],
    ] as const)
      assert.throws(() => inspect(triangle(changes)), { message });
  });

  test("holds each profile to its own requirement", (): void => {
    assert.throws(() => inspect(triangle({ meshes: [], nodes: [{}] })), {
      message: "External model has no mesh to render or review.",
    });
    assert.throws(() => inspect(triangle(), { profile: "gltf-motion-v1" }), {
      message: 'Profile "gltf-motion-v1" requires at least one animation.',
    });
    assert.throws(() => inspect(triangle(), { profile: "gltf-humanoid-v1" }), {
      message: 'Profile "gltf-humanoid-v1" requires a skin and a normalized hips/pelvis joint.',
    });
    // A humanoid profile checks the skin binding before the VRM container.
    assert.throws(() => inspect(triangle(), { profile: "vrm-humanoid-v1" }), {
      message: "Humanoid profiles require at least one mesh node with a complete skin binding.",
    });
  });
});
