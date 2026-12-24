import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieExternalModelInspection } from "@automovie/interface";

import { createMotionFixture, type IMotionFixture } from "../test/ingest/createMotionFixture";
import { encodeGlbFixture } from "../test/ingest/encodeGlbFixture";
import { encodeMotionFixture } from "../test/ingest/encodeMotionFixture";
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

  test("refuses an unsupported profile or asset version", (): void => {
    assert.throws((): ReturnType<typeof inspect> => inspect(triangle(), { profile: "fbx" as Props["profile"] }), {
      message: 'Unsupported external-model ingest profile "fbx".',
    });
    assert.throws((): ReturnType<typeof inspect> => inspect(triangle({ asset: { version: "1.0" } })), {
      message: "The file is glTF 1.0, whose parts have other names and forms than those of glTF 2.0.",
    });
  });

  test("tells the container by the bytes, whatever the path ends in", (): void => {
    assert.equal(inspect(triangle(), { path: "chair.glb" }).format, "gltf");
    const bytes: Uint8Array = encodeGlbFixture(
      JSON.stringify(triangle({ buffers: [{ byteLength: POSITIONS.length }] })),
      POSITIONS,
    );
    assert.equal(inspect({}, { path: "chair", bytes }).format, "glb");
    assert.throws((): unknown => inspect({}, { bytes: Uint8Array.of(1, 2, 3) }), /JSON is invalid/u);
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

  test("returns the clips and nodes of a motion with the path and size they came from", (): void => {
    const fixture: IMotionFixture = createMotionFixture();
    const bytes: Uint8Array = encodeMotionFixture(fixture);
    const { motion }: IAutoMovieExternalModelInspection = inspect({}, { path: "walk.glb", bytes, profile: "gltf-motion-v1" });
    assert.ok(motion);
    assert.deepEqual([motion.path, motion.byteLength], ["walk.glb", bytes.byteLength]);
    assert.deepEqual(motion.nodeIds, fixture.nodes.map((_: unknown, index: number): string => `node_${index}`));
    assert.deepEqual(motion.nodes.map(({ id }): string => id), motion.nodeIds);
    assert.equal(motion.nodes.some((node: object): boolean => "matrix" in node), false);
    assert.equal(motion.takes[0]!.tracks.length, fixture.tracks.length);
    fixture.nodes[2]!.rotation = [0, 0, 0, 0.5];
    const turned: IAutoMovieExternalModelInspection = inspect({}, { bytes: encodeMotionFixture(fixture), profile: "gltf-motion-v1" });
    assert.deepEqual(turned.motion!.nodes[2]!.transform.rotation, { x: 0, y: 0, z: 0, w: 1 });
    assert.deepEqual(turned.findings!.map(({ path }): string => path), ["nodes[2].rotation"]);
  });

  test("names what a file lacks for each profile and still returns its facts", (): void => {
    const cases: readonly [Document, Props["profile"], string[]][] = [
      [triangle({ meshes: [], nodes: [{}] }), "gltf-static-v1", ["meshes"]],
      [triangle(), "gltf-motion-v1", ["animations"]],
      [triangle(), "gltf-humanoid-v1", ["skins", "nodes"]],
      [triangle(), "vrm-humanoid-v1", ["skins", "container", "extensions"]],
      // The skin stands beside the mesh, but no node binds the two.
      [{ ...humanoid(), nodes: [{ mesh: 0 }, { name: "Hips" }] }, "gltf-humanoid-v1", ["nodes"]],
      // A VRM humanoid in glTF JSON lacks the container and the other bones.
      [humanoid(), "vrm-humanoid-v1", ["extensions.VRMC_vrm.humanoid", "container"]],
    ];
    for (const [document, profile, paths] of cases) {
      const inspection: IAutoMovieExternalModelInspection = inspect(document, { profile });
      assert.equal(inspection.profile, profile);
      assert.deepEqual(inspection.findings!.map(({ path }): string => path), paths);
    }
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

  test("reads the declared bones of a VRM humanoid and names the missing ones", (): void => {
    const { humanoidBones, findings }: IAutoMovieExternalModelInspection = inspectExternalModelBytes({
      path: "assets/actor.vrm",
      bytes: encodeGlbFixture(JSON.stringify(humanoid())),
      profile: "vrm-humanoid-v1",
    });
    assert.deepEqual(humanoidBones, [{ bone: "hips", node: 1, weighted: true }]);
    assert.equal(findings!.length, 1);
    assert.match(findings![0]!.reason, /missing: .*head/u);
  });
});
