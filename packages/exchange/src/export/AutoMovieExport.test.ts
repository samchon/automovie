import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type {
  IAutoMovieExportDelivery,
  IAutoMovieExportError,
  IAutoMovieExportResource,
  IAutoMovieModel,
  IAutoMovieSceneDisplay,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createExportModel } from "../internal/test/export/createExportModel";
import { createSkinRig } from "../internal/test/export/createSkinRig";
import { AutoMovieExport } from "./AutoMovieExport";

function packBuffer(arrays: readonly ArrayBufferView[]): {
  readonly uri: string;
  readonly byteLength: number;
  readonly offsets: readonly number[];
} {
  let total: number = 0;
  const offsets: number[] = [];
  for (const view of arrays) {
    total = Math.ceil(total / 4) * 4;
    offsets.push(total);
    total += view.byteLength;
  }
  const merged: Uint8Array = new Uint8Array(total);
  for (let i: number = 0; i < arrays.length; ++i) {
    const view: ArrayBufferView = arrays[i]!;
    merged.set(
      new Uint8Array(view.buffer, view.byteOffset, view.byteLength),
      offsets[i]!,
    );
  }
  return {
    uri: `data:application/octet-stream;base64,${Buffer.from(merged).toString("base64")}`,
    byteLength: total,
    offsets,
  };
}

function buildSkinnedGltfBytes(options?: {
  readonly nodeNames?: readonly [string, string];
  readonly includeVrmRole?: boolean;
  readonly includeBadInlineImage?: boolean;
}): Uint8Array<ArrayBuffer> {
  const positions: Float32Array = new Float32Array([
    0, 0, 0,
    1, 0, 0,
    0, 1, 0,
  ]);
  const joints: Uint16Array = new Uint16Array([
    0, 0, 0, 0,
    0, 0, 0, 0,
    0, 0, 0, 0,
  ]);
  const weights: Float32Array = new Float32Array([
    1, 0, 0, 0,
    1, 0, 0, 0,
    1, 0, 0, 0,
  ]);
  const packed = packBuffer([positions, joints, weights]);
  const [firstName, secondName] = options?.nodeNames ?? ["JointA", "JointB"];
  const doc: Record<string, unknown> = {
    asset: { version: "2.0" },
    scene: 0,
    scenes: [{ nodes: [0, 2, 4] }],
    nodes: [
      { name: firstName, children: [1] },
      { name: "prop_a", mesh: 0 },
      { name: secondName, children: [3] },
      { name: "prop_b", mesh: 0 },
      { name: "skinned_body", mesh: 1, skin: 0 },
    ],
    skins: [{ joints: [0] }],
    meshes: [
      { name: "tri", primitives: [{ attributes: { POSITION: 0 } }] },
      {
        name: "skinned_tri",
        primitives: [
          { attributes: { POSITION: 0, JOINTS_0: 1, WEIGHTS_0: 2 } },
        ],
      },
    ],
    buffers: [{ uri: packed.uri, byteLength: packed.byteLength }],
    bufferViews: [
      { buffer: 0, byteOffset: packed.offsets[0], byteLength: positions.byteLength },
      { buffer: 0, byteOffset: packed.offsets[1], byteLength: joints.byteLength },
      { buffer: 0, byteOffset: packed.offsets[2], byteLength: weights.byteLength },
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: 3, type: "VEC3", min: [0, 0, 0], max: [1, 1, 0] },
      { bufferView: 1, componentType: 5123, count: 3, type: "VEC4" },
      { bufferView: 2, componentType: 5126, count: 3, type: "VEC4" },
    ],
  };
  if (options?.includeVrmRole) {
    doc.extensions = {
      VRMC_vrm: {
        specVersion: "1.0",
        humanoid: { humanBones: { hips: { node: 0 } } },
      },
    };
  }
  if (options?.includeBadInlineImage) {
    doc.images = [{ uri: "data:image/png;base64,!!!invalid!!!" }];
  }
  return new TextEncoder().encode(JSON.stringify(doc)) as Uint8Array<ArrayBuffer>;
}

function makeResource(
  id: string,
  bytes: Uint8Array<ArrayBuffer>,
): IAutoMovieExportResource {
  return {
    id,
    digest: AutoMovieGeometryPicture.digestAutoMovieBytes(bytes),
    mimeType: "model/gltf+json",
    bytes: bytes.byteLength,
    distributable: true,
  };
}

function makeRiggedImportedModel(
  id: string,
  assetId: string,
  links: readonly (readonly [string, string | null, number, number?, number?])[],
): IAutoMovieModel {
  return {
    ...createExportModel(),
    id,
    origin: "imported",
    asset: assetId,
    rig: createSkinRig(links),
  };
}

describe("AutoMovieExport", (): void => {
  test("model enforces caller-only jointMapping across unmapped VRM, accepted, ambiguous/partial, and single inline image decode", async (): Promise<void> => {
    const assetId: string = "assets/rigged.gltf";
    const vrmGltfBytes: Uint8Array<ArrayBuffer> = buildSkinnedGltfBytes({
      nodeNames: ["hips", "spine"],
      includeVrmRole: true,
      includeBadInlineImage: true,
    });
    const resource: IAutoMovieExportResource = makeResource(assetId, vrmGltfBytes);
    const model: IAutoMovieModel = makeRiggedImportedModel("rigged-1", assetId, [
      ["hips", null, 0, 1, 0],
      ["spine", "hips", 0, 0.3, 0],
    ]);
    const resolve = async (
      req: IAutoMovieExportResource,
    ): Promise<Uint8Array | null> => (req.id === assetId ? vrmGltfBytes : null);

    // 1. Without caller jointMapping: VRM roles stay source data and do NOT bind silently.
    // Inline image fault is emitted once (not duplicated by a second decode).
    const unmapped = await AutoMovieExport.write({
      ...AutoMovieExport.model({
        model,
        format: "glb",
        recipient: "glTF Transform 4.5",
        generation: { resources: [resource] },
      }),
      resolve,
    });
    assert.equal(unmapped.success, true);
    const unmappedWarnings: readonly IAutoMovieExportError[] = unmapped.warnings ?? [];
    assert.ok(
      unmappedWarnings.some(
        (w: IAutoMovieExportError): boolean =>
          w.path.endsWith(".skins[0].joints[0]") && w.reason.includes("unmapped"),
      ),
      JSON.stringify(unmappedWarnings),
    );
    assert.equal(
      unmappedWarnings.filter((w: IAutoMovieExportError): boolean =>
        w.path.endsWith(".images[0].uri"),
      ).length,
      1,
      JSON.stringify(unmappedWarnings),
    );

    // 2. With explicit caller jointMapping: accepted cleanly with zero unmapped warnings.
    const cleanGltfBytes: Uint8Array<ArrayBuffer> = buildSkinnedGltfBytes({
      nodeNames: ["ArmNodeA", "ArmNodeB"],
    });
    const cleanResource: IAutoMovieExportResource = makeResource(
      assetId,
      cleanGltfBytes,
    );
    const craneModel: IAutoMovieModel = makeRiggedImportedModel(
      "crane-1",
      assetId,
      [
        ["boom", null, 0, 1, 0],
        ["stick", "boom", 0, 0.5, 0],
      ],
    );
    const accepted = await AutoMovieExport.write({
      ...AutoMovieExport.model({
        model: craneModel,
        format: "glb",
        recipient: "glTF Transform 4.5",
        generation: { resources: [cleanResource] },
        jointMapping: {
          name: "crane-caller",
          entries: [
            { from: "ArmNodeA", to: "boom" },
            { from: "ArmNodeB", to: "stick" },
          ],
        },
      }),
      resolve: async (req: IAutoMovieExportResource): Promise<Uint8Array | null> =>
        req.id === assetId ? cleanGltfBytes : null,
    });
    assert.equal(accepted.success, true);
    const acceptedMappingWarnings: IAutoMovieExportError[] = (
      accepted.warnings ?? []
    ).filter(
      (w: IAutoMovieExportError): boolean =>
        w.path.includes("jointMapping") || w.path.includes("skins[0].joints"),
    );
    assert.deepEqual(acceptedMappingWarnings, []);
    const delivery: IAutoMovieExportDelivery = accepted.value;
    assert.equal(delivery.files.length, 1);

    // 3. Ambiguous & partial mapping: duplicate node name reports ambiguity while valid entry binds.
    const dupGltfBytes: Uint8Array<ArrayBuffer> = buildSkinnedGltfBytes({
      nodeNames: ["DupJoint", "DupJoint"],
    });
    const dupResource: IAutoMovieExportResource = makeResource(assetId, dupGltfBytes);
    const ambiguous = await AutoMovieExport.write({
      ...AutoMovieExport.model({
        model: craneModel,
        format: "glb",
        recipient: "glTF Transform 4.5",
        generation: { resources: [dupResource] },
        jointMapping: {
          name: "ambiguous-crane",
          entries: [
            { from: "DupJoint", to: "boom" },
            { from: "MissingNode", to: "stick" },
          ],
        },
      }),
      resolve: async (req: IAutoMovieExportResource): Promise<Uint8Array | null> =>
        req.id === assetId ? dupGltfBytes : null,
    });
    assert.equal(ambiguous.success, true);
    const ambWarnings: readonly IAutoMovieExportError[] = ambiguous.warnings ?? [];
    assert.ok(
      ambWarnings.some((w: IAutoMovieExportError): boolean =>
        w.reason.includes("matched multiple nodes"),
      ),
      JSON.stringify(ambWarnings),
    );
    assert.ok(
      ambWarnings.some((w: IAutoMovieExportError): boolean =>
        w.reason.includes("matched no node"),
      ),
      JSON.stringify(ambWarnings),
    );
  });

  test("scene threads distinct per-model jointMappings while sharing one primary external asset", async (): Promise<void> => {
    const assetId: string = "assets/shared.gltf";
    const gltfBytes: Uint8Array<ArrayBuffer> = buildSkinnedGltfBytes({
      nodeNames: ["JointA", "JointB"],
    });
    const resource: IAutoMovieExportResource = makeResource(assetId, gltfBytes);
    const modelA: IAutoMovieModel = makeRiggedImportedModel("bot-a", assetId, [
      ["rootA", null, 0, 1, 0],
      ["tipA", "rootA", 0, 0.5, 0],
    ]);
    const modelB: IAutoMovieModel = makeRiggedImportedModel("bot-b", assetId, [
      ["rootB", null, 0, 1, 0],
      ["tipB", "rootB", 0, 0.5, 0],
    ]);
    const scene: IAutoMovieSceneDisplay = {
      id: "stage-1",
      name: "Shared Stage",
      nodes: [
        {
          id: "place-a",
          model: modelA.id,
          transform: {
            translation: { x: -1, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
          pose: null,
          motion: null,
        },
        {
          id: "place-b",
          model: modelB.id,
          transform: {
            translation: { x: 1, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
          pose: null,
          motion: null,
        },
      ],
      cameras: [],
      lights: [],
      environment: null,
    };

    const props: AutoMovieExport.IProps = AutoMovieExport.scene({
      scene,
      models: [modelA, modelB],
      format: "glb",
      recipient: "glTF Transform 4.5",
      generation: { resources: [resource] },
      jointMappings: {
        [modelA.id]: {
          name: "map-a",
          entries: [
            { from: "JointA", to: "rootA" },
            { from: "JointB", to: "tipA" },
          ],
        },
        [modelB.id]: {
          name: "map-b",
          entries: [
            { from: "JointA", to: "rootB" },
            { from: "JointB", to: "tipB" },
          ],
        },
      },
    });
    const admitted = AutoMovieExport.admit(props);
    assert.equal(admitted.success, true);
    let resolveCalls: number = 0;
    const prepared = await admitted.value.prepare(
      async (req: IAutoMovieExportResource): Promise<Uint8Array | null> => {
        if (req.id === assetId) {
          ++resolveCalls;
          return gltfBytes;
        }
        return null;
      },
    );
    assert.equal(prepared.success, true);
    assert.equal(resolveCalls, 1);
    const written = prepared.value.write();
    assert.equal(written.success, true);
    assert.equal(written.value.files.length, 1);
    const allWarnings: IAutoMovieExportError[] = [
      ...(admitted.warnings ?? []),
      ...(prepared.warnings ?? []),
      ...(written.warnings ?? []),
    ].filter(
      (w: IAutoMovieExportError): boolean =>
        w.path.includes("jointMapping") || w.path.includes("skins[0].joints"),
    );
    assert.deepEqual(allWarnings, []);
  });
});
