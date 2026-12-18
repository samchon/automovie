import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieExternalModelInspection } from "@automovie/interface";

import { encodeGlbFixture } from "../test/ingest/encodeGlbFixture";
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

/**
 * The triangle skinned fully to a "Hips" joint, node 1: unsigned-byte joint
 * indices 0 and FLOAT weights (1, 0, 0, 0) at each vertex, with VRM 1
 * metadata mapping the hips to the same node.
 */
function humanoid(): Document {
  const payload: Uint8Array = new Uint8Array(96);
  payload.set(POSITIONS);
  const weights: Float32Array = new Float32Array(12);
  for (let vertex: number = 0; vertex < 3; ++vertex) weights[vertex * 4] = 1;
  payload.set(new Uint8Array(weights.buffer), 48);
  return triangle({
    scenes: [{ nodes: [0, 1] }],
    nodes: [{ mesh: 0, skin: 0 }, { name: "Hips" }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, JOINTS_0: 1, WEIGHTS_0: 2 } }] }],
    skins: [{ joints: [1] }],
    buffers: [
      {
        uri: `data:application/octet-stream;base64,${btoa(String.fromCharCode(...payload))}`,
        byteLength: payload.length,
      },
    ],
    bufferViews: [
      { buffer: 0, byteLength: 36 },
      { buffer: 0, byteOffset: 36, byteLength: 12 },
      { buffer: 0, byteOffset: 48, byteLength: 48 },
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: 3, type: "VEC3" },
      { bufferView: 1, componentType: 5121, count: 3, type: "VEC4" },
      { bufferView: 2, componentType: 5126, count: 3, type: "VEC4" },
    ],
    extensionsUsed: ["VRMC_vrm"],
    extensions: { VRMC_vrm: { specVersion: "1.0", humanoid: { humanBones: { hips: { node: 1 } } } } },
  });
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
    assert.throws((): ReturnType<typeof inspect> => inspect(triangle(), { profile: "fbx" as Props["profile"] }), {
      message: 'Unsupported external-model ingest profile "fbx".',
    });
    assert.throws((): ReturnType<typeof inspect> => inspect(triangle(), { path: "chair.fbx" }), {
      message: 'External model "chair.fbx" must end in .gltf, .glb, or .vrm.',
    });
    assert.throws((): ReturnType<typeof inspect> => inspect(triangle({ asset: { version: "1.0" } })), {
      message: 'External models must declare glTF asset.version "2.0".',
    });
  });

  test("refuses scene roots that repeat or have a parent", (): void => {
    assert.throws((): ReturnType<typeof inspect> => inspect(triangle({ scenes: [{ nodes: [0, 0] }] })), {
      message: "scenes[0].nodes[1] repeats root node 0.",
    });
    assert.throws((): ReturnType<typeof inspect> => inspect(triangle({ nodes: [{ children: [1] }, { mesh: 0 }], scenes: [{ nodes: [1] }] })), {
      message: "scenes[0].nodes[0] references non-root node 1.",
    });
    assert.throws((): ReturnType<typeof inspect> => inspect(triangle({ scene: 1 })), {
      message: "scene does not resolve inside its declared inventory.",
    });
    assert.throws((): ReturnType<typeof inspect> => inspect(triangle({ scenes: [{ nodes: [3] }] })), {
      message: "scenes[0].nodes[0] does not resolve inside its declared inventory.",
    });
    // Separate scenes may share a root.
    assert.equal(inspect(triangle({ scenes: [{ nodes: [0] }, { nodes: [0] }], scene: 1 })).counts.nodes, 1);
  });

  test("refuses a child index outside the node inventory", (): void => {
    for (const child of [1, -1, 0.5])
      assert.throws((): ReturnType<typeof inspect> => inspect(triangle({ nodes: [{ mesh: 0, children: [child] }] })), {
        message: "nodes[0].children[0] does not resolve inside its declared inventory.",
      });
  });

  test("admits any declared node transform and an empty node forest under the static profile", (): void => {
    // The motion profile's transform restrictions belong to its node reader alone.
    for (const node of [
      { mesh: 0, matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 4, 5, 6, 1] },
      { mesh: 0, scale: [0, 1, 1] },
      { mesh: 0, scale: [-1, 1, 1] },
    ])
      assert.equal(inspect(triangle({ nodes: [node] })).profile, "gltf-static-v1");
    assert.equal(inspect(triangle({ nodes: [], scenes: [{}] })).counts.nodes, 0);
  });

  test("admits a root-less scene and an unselected scene library, but no selected scene without one", (): void => {
    assert.equal(inspect(triangle({ scenes: [{}] })).counts.nodes, 1);
    for (const scenes of [undefined, []]) {
      assert.equal(inspect(triangle({ scene: undefined, scenes })).counts.nodes, 1);
      assert.throws((): ReturnType<typeof inspect> => inspect(triangle({ scene: 0, scenes })), {
        message: "scene does not resolve inside its declared inventory.",
      });
    }
  });

  test("refuses malformed buffers, meshes, skins, views and accessors by path", (): void => {
    const accessor: Record<string, unknown> = { bufferView: 0, componentType: 5126, count: 3, type: "VEC3" };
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
      assert.throws((): ReturnType<typeof inspect> => inspect(triangle(changes)), { message });
  });

  test("holds each profile to its own requirement", (): void => {
    assert.throws((): ReturnType<typeof inspect> => inspect(triangle({ meshes: [], nodes: [{}] })), {
      message: "External model has no mesh to render or review.",
    });
    assert.throws((): ReturnType<typeof inspect> => inspect(triangle(), { profile: "gltf-motion-v1" }), {
      message: 'Profile "gltf-motion-v1" requires at least one animation.',
    });
    assert.throws((): ReturnType<typeof inspect> => inspect(triangle(), { profile: "gltf-humanoid-v1" }), {
      message: 'Profile "gltf-humanoid-v1" requires a skin and a normalized hips/pelvis joint.',
    });
    // A humanoid profile checks the skin binding before the VRM container.
    assert.throws((): ReturnType<typeof inspect> => inspect(triangle(), { profile: "vrm-humanoid-v1" }), {
      message: "Humanoid profiles require at least one mesh node with a complete skin binding.",
    });
    // A complete VRM humanoid still needs a GLB or VRM container.
    assert.throws((): ReturnType<typeof inspect> => inspect(humanoid(), { profile: "vrm-humanoid-v1" }), {
      message: 'Profile "vrm-humanoid-v1" requires a GLB/VRM container with VRM or VRMC_vrm metadata.',
    });
  });

  test("maps a weighted hips joint by its name under the glTF humanoid profile", (): void => {
    assert.deepEqual(inspect(humanoid(), { profile: "gltf-humanoid-v1" }).humanoidBones, [
      { bone: "hips", node: 1, weighted: true },
    ]);
  });

  test("reports every claimant of a contested slot and weighted joints no slot took", (): void => {
    function rig(names: readonly string[]): IAutoMovieExternalModelInspection {
      return inspect(
        {
          ...humanoid(),
          scenes: [{ nodes: [0, 1, 2] }],
          nodes: [{ mesh: 0, skin: 0 }, ...names.map((name: string): object => ({ name }))],
          skins: [{ joints: [1, 2] }],
        },
        { profile: "gltf-humanoid-v1" },
      );
    }
    const contested: IAutoMovieExternalModelInspection = rig(["Hips", "pelvis"]);
    assert.deepEqual(contested.humanoidBones, [{ bone: "hips", node: 1, weighted: true }]);
    assert.deepEqual(contested.humanoidConflicts, [{ bone: "hips", nodes: [1, 2] }]);
    assert.equal("unmappedJoints" in contested, false);
    // Every vertex follows the first joint, which no convention names.
    const loose: IAutoMovieExternalModelInspection = rig(["lamp", "Hips"]);
    assert.deepEqual(loose.humanoidBones, [{ bone: "hips", node: 2, weighted: false }]);
    assert.deepEqual(loose.unmappedJoints, [1]);
    assert.equal("humanoidConflicts" in loose, false);
  });

  test("admits a VRM humanoid only with its required bones", (): void => {
    assert.throws(
      (): unknown =>
        inspectExternalModelBytes({
          path: "assets/actor.vrm",
          bytes: encodeGlbFixture(JSON.stringify(humanoid())),
          profile: "vrm-humanoid-v1",
        }),
      /^Error: VRM humanoid is missing required humanoid bones: .*head/u,
    );
  });
});
