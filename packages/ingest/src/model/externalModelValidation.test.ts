import type { IAutoMovieExternalModelInspection } from "@automovie/interface";

import { throwsError } from "../../../../test/src/features/internal/throwsError";
import {
  encodeGlbFixture,
} from "../../../../tooling/test-runner/src/support/ingest/encodeGlbFixture";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieIngestExternalModel } from "../index";

type JsonPath = readonly (number | string)[];

describe("AutoMovieIngestExternalModel.inspectBytes validation", (): void => {
  test("requires an object at the glTF root", (): void => {
    assert.ok(rejects(null, "glTF root must be an object"));
  });

  describe("refuses malformed glTF fields and references", (): void => {
    const fields: readonly [label: string, path: JsonPath, value: unknown, diagnosis: string][] = [
      ["asset must be object", ["asset"], null, "glTF asset must be an object"],
      ["asset version must be two", ["asset", "version"], "1.0", "asset.version"],
      ["optional inventory must be array", ["nodes"], {}, "nodes must be an array"],
      ["node must be object", ["nodes", 0], null, "nodes[0] must be an object"],
      ["node mesh must resolve", ["nodes", 0, "mesh"], 9, "nodes[0].mesh"],
      ["node skin must resolve", ["nodes", 0, "skin"], 0, "nodes[0].skin"],
      [
        "node children must be array",
        ["nodes", 0, "children"],
        0,
        "children must be an array",
      ],
      ["node child must resolve", ["nodes", 0, "children"], [9], "children[0]"],
      ["scene must be object", ["scenes", 0], null, "scenes[0] must be an object"],
      ["scene node must resolve", ["scenes", 0, "nodes"], [9], "scenes[0].nodes[0]"],
      ["buffer must be object", ["buffers", 0], null, "buffers[0] must be an object"],
      [
        "buffer length must be number",
        ["buffers", 0, "byteLength"],
        "12",
        "positive safe integer",
      ],
      [
        "buffer length must be safe",
        ["buffers", 0, "byteLength"],
        1.5,
        "positive safe integer",
      ],
      [
        "buffer length must be positive",
        ["buffers", 0, "byteLength"],
        0,
        "positive safe integer",
      ],
      ["json buffer needs uri", ["buffers", 0, "uri"], undefined, "uri is required"],
      ["mesh must be object", ["meshes", 0], null, "meshes[0] must be an object"],
      [
        "primitives must be array",
        ["meshes", 0, "primitives"],
        null,
        "primitives must be an array",
      ],
      [
        "mesh needs primitive",
        ["meshes", 0, "primitives"],
        [],
        "has no render primitive",
      ],
      [
        "primitive must be object",
        ["meshes", 0, "primitives", 0],
        null,
        "primitives[0] must be an object",
      ],
      [
        "attributes must be object",
        ["meshes", 0, "primitives", 0, "attributes"],
        null,
        "attributes must be an object",
      ],
      [
        "position is required",
        ["meshes", 0, "primitives", 0, "attributes", "POSITION"],
        undefined,
        "attributes.POSITION",
      ],
      [
        "indices must resolve",
        ["meshes", 0, "primitives", 0, "indices"],
        9,
        ".indices",
      ],
      [
        "buffer view must be object",
        ["bufferViews", 0],
        null,
        "bufferViews[0] must be an object",
      ],
      [
        "buffer view buffer must resolve",
        ["bufferViews", 0, "buffer"],
        9,
        "bufferViews[0].buffer",
      ],
      [
        "buffer view length must be positive",
        ["bufferViews", 0, "byteLength"],
        0,
        "positive safe integer",
      ],
      [
        "buffer view offset must be number",
        ["bufferViews", 0, "byteOffset"],
        "0",
        "non-negative safe integer",
      ],
      [
        "buffer view offset must be safe",
        ["bufferViews", 0, "byteOffset"],
        0.5,
        "non-negative safe integer",
      ],
      [
        "buffer view offset must be nonnegative",
        ["bufferViews", 0, "byteOffset"],
        -1,
        "non-negative safe integer",
      ],
      [
        "string byte stride",
        ["bufferViews", 0, "byteStride"],
        "4",
        "byteStride must be a 4-byte-aligned integer",
      ],
      [
        "too small byte stride",
        ["bufferViews", 0, "byteStride"],
        3,
        "byteStride must be a 4-byte-aligned integer",
      ],
      [
        "too large byte stride",
        ["bufferViews", 0, "byteStride"],
        256,
        "byteStride must be a 4-byte-aligned integer",
      ],
      [
        "unaligned byte stride",
        ["bufferViews", 0, "byteStride"],
        6,
        "byteStride must be a 4-byte-aligned integer",
      ],
      [
        "accessor must be object",
        ["accessors", 0],
        null,
        "accessors[0] must be an object",
      ],
      [
        "accessor buffer view must resolve",
        ["accessors", 0, "bufferView"],
        9,
        "accessors[0].bufferView",
      ],
      [
        "accessor count must be positive",
        ["accessors", 0, "count"],
        0,
        "positive safe integer",
      ],
      [
        "accessor offset must be nonnegative",
        ["accessors", 0, "byteOffset"],
        -1,
        "non-negative safe integer",
      ],
      [
        "component type must be number",
        ["accessors", 0, "componentType"],
        "FLOAT",
        "unsupported componentType",
      ],
      [
        "component type must be supported",
        ["accessors", 0, "componentType"],
        999,
        "unsupported componentType",
      ],
      [
        "accessor shape must be string",
        ["accessors", 0, "type"],
        3,
        "unsupported componentType or shape",
      ],
      [
        "accessor shape must be supported",
        ["accessors", 0, "type"],
        "VEC5",
        "unsupported componentType or shape",
      ],
      [
        "accessor needs storage",
        ["accessors", 0, "bufferView"],
        undefined,
        "needs a bufferView",
      ],
      [
        "stride must cover element",
        ["bufferViews", 0, "byteStride"],
        8,
        "element size 12 exceeds",
      ],
    ];
    for (const [label, field, value, diagnosis] of fields)
      test(label, (): void => {
        assert.ok(rejects(set(baseDocument(), field, value), diagnosis));
      });
  });

  describe("validates resident buffers, data URIs, GLB payloads and sparse accessors", (): void => {
    const cases: readonly [string, () => boolean][] = [
      [
        "accessor must fit view",
        (): boolean =>
          rejects(
            changed(["bufferViews", 0, "byteLength"], 8),
            "requires 12 bytes",
          ),
      ],
      [
        "image must be object",
        (): boolean =>
          rejects(changed(["images"], [null]), "images[0] must be an object"),
      ],
      [
        "embedded image needs view",
        (): boolean => rejects(changed(["images"], [{}]), "images[0].bufferView"),
      ],
      [
        "extensions must be object",
        (): boolean =>
          rejects(changed(["extensions"], []), "extensions must be an object"),
      ],
      [
        "extension name must be string",
        (): boolean =>
          rejects(changed(["extensionsUsed"], [1]), "extensionsUsed[0]"),
      ],
      [
        "extension name must be nonblank",
        (): boolean =>
          rejects(changed(["extensionsUsed"], [" "]), "extensionsUsed[0]"),
      ],
      [
        "buffer uri must be string",
        (): boolean =>
          rejects(
            changed(["buffers", 0, "uri"], 3),
            "must be a non-empty URI string",
          ),
      ],
      [
        "buffer uri must be nonempty",
        (): boolean =>
          rejects(
            changed(["buffers", 0, "uri"], ""),
            "must be a non-empty URI string",
          ),
      ],
      [
        "conflicting buffer lengths",
        (): boolean =>
          rejects({
              ...baseDocument(),
              buffers: [
                { byteLength: 12, uri: "mesh.bin" },
                { byteLength: 16, uri: "mesh.bin" },
              ],
            }, "conflicting resource roles or lengths"),
      ],
      [
        "buffer image role conflict",
        (): boolean =>
          rejects(
            changed(["images"], [{ uri: "mesh.bin" }]),
            "declared as both a buffer and an image",
          ),
      ],
      [
        "missing external buffer",
        (): boolean =>
          rejects(
            baseDocument(),
            "has no builder-resolved resident bytes",
            "gltf-static-v1",
            (): Uint8Array | null => null,
          ),
      ],
      [
        "external buffer length mismatch",
        (): boolean =>
          rejects(
            baseDocument(),
            "has 1 bytes, not declared",
            "gltf-static-v1",
            (): Uint8Array => Buffer.alloc(1),
          ),
      ],
      [
        "missing external image",
        (): boolean =>
          rejects(
            changed(["images"], [{ uri: "image.png" }]),
            "has no non-empty builder-resolved resident bytes",
            "gltf-static-v1",
            resolveOnlyBuffer,
          ),
      ],
      [
        "empty external image",
        (): boolean =>
          rejects(
            changed(["images"], [{ uri: "image.png" }]),
            "has no non-empty builder-resolved resident bytes",
            "gltf-static-v1",
            (uri: string): Uint8Array | null =>
              uri === "mesh.bin" ? Buffer.alloc(12) : Buffer.alloc(0),
          ),
      ],
      [
        "incomplete data uri",
        (): boolean =>
          rejects(
            changed(["buffers", 0, "uri"], "data:"),
            "not a complete data URI",
          ),
      ],
      [
        "noncanonical base64 length",
        (): boolean =>
          rejects(
            dataDocument("data:application/octet-stream;base64,A"),
            "base64 payload is not canonical",
          ),
      ],
      [
        "noncanonical base64 alphabet",
        (): boolean =>
          rejects(
            dataDocument("data:application/octet-stream;base64,!!!!!!!!!!!!"),
            "base64 payload is not canonical",
          ),
      ],
      [
        "base64 length mismatch",
        (): boolean =>
          rejects(
            dataDocument("data:application/octet-stream;base64,AA=="),
            "data URI has 1 bytes",
          ),
      ],
      [
        "invalid percent escape",
        (): boolean =>
          rejects(
            dataDocument("data:application/octet-stream,%0"),
            "percent escape is incomplete",
          ),
      ],
      [
        "valid base64 data",
        (): boolean =>
          accepts(
            dataDocument(
              `data:application/octet-stream;base64,${Buffer.alloc(12).toString("base64")}`,
            ),
          ),
      ],
      [
        "valid percent data",
        (): boolean =>
          accepts(
            dataDocument(
              "data:application/octet-stream,%00%00%00%00%00%00%00%00%00%00%00%00",
            ),
          ),
      ],
      [
        "valid raw data",
        (): boolean =>
          accepts(dataDocument("data:application/octet-stream,abcdefghijkl")),
      ],
      [
        "raw astral data encodes whole code points",
        (): boolean =>
          accepts(
            dataDocument(
              "data:application/octet-stream,\u{1F600}\u{1F600}\u{1F600}",
            ),
          ),
      ],
      [
        "embedded image data",
        (): boolean =>
          accepts(changed(["images"], [{ uri: "data:image/png;base64,AQ==" }])),
      ],
      [
        "embedded image canonical single padding",
        (): boolean =>
          accepts(changed(["images"], [{ uri: "data:image/png;base64,AQI=" }])),
      ],
      [
        "base64 two padding bits must be zero",
        (): boolean =>
          rejects(
            changed(["images"], [{ uri: "data:image/png;base64,AR==" }]),
            "base64 payload is not canonical",
          ),
      ],
      [
        "base64 single padding bits must be zero",
        (): boolean =>
          rejects(
            changed(["images"], [{ uri: "data:image/png;base64,AQJ=" }]),
            "base64 payload is not canonical",
          ),
      ],
      [
        "embedded image buffer view",
        (): boolean => accepts(changed(["images"], [{ bufferView: 0 }])),
      ],
      [
        "buffer view must fit buffer",
        (): boolean =>
          rejects(
            changed(["bufferViews", 0, "byteLength"], 16),
            "exceeds buffers[0]",
          ),
      ],
      [
        "static profile needs mesh",
        (): boolean => rejects({ ...baseDocument(), meshes: [], nodes: [], scenes: [] }, "has no mesh to render or review"),
      ],
      [
        "static profile leaves animation for its loader",
        (): boolean =>
          inspect(changed(["animations"], [{}])).motion === undefined,
      ],
      [
        "glb needs bin",
        (): boolean => rejectsGlb(embeddedDocument(), null, "has no BIN chunk"),
      ],
      [
        "glb bin allows padding",
        (): boolean => acceptsGlb(embeddedDocument(9), Buffer.alloc(12)),
      ],
      [
        "glb bin must cover declared length",
        (): boolean =>
          rejectsGlb(embeddedDocument(13), Buffer.alloc(12), "does not cover"),
      ],
      [
        "glb bin padding is bounded",
        (): boolean =>
          rejectsGlb(embeddedDocument(8), Buffer.alloc(12), "does not cover"),
      ],
      [
        "glb bin needs buffer",
        (): boolean =>
          rejectsGlb(
            { asset: { version: "2.0" }, nodes: [] },
            Buffer.alloc(4),
            "declares no buffer",
          ),
      ],
      [
        "glb bin cannot be orphaned",
        (): boolean =>
          rejectsGlb(
            baseDocument(),
            Buffer.alloc(12),
            "BIN chunk is orphaned",
            resolveOnlyBuffer,
          ),
      ],
      [
        "glb second buffer cannot use bin",
        (): boolean =>
          rejectsGlb(
            { ...embeddedDocument(), buffers: [{ byteLength: 12 }, { byteLength: 4 }] },
            Buffer.alloc(12),
            "cannot use the GLB BIN chunk",
          ),
      ],
      ["valid sparse accessor", (): boolean => accepts(sparseDocument())],
      [
        "sparse count cannot exceed accessor",
        (): boolean =>
          rejects(
            set(sparseDocument(), ["accessors", 0, "sparse", "count"], 2),
            "sparse.count exceeds",
          ),
      ],
      [
        "sparse indices must be object",
        (): boolean =>
          rejects(
            set(sparseDocument(), ["accessors", 0, "sparse", "indices"], null),
            "sparse.indices must be an object",
          ),
      ],
      [
        "sparse values must be object",
        (): boolean =>
          rejects(
            set(sparseDocument(), ["accessors", 0, "sparse", "values"], null),
            "sparse.values must be an object",
          ),
      ],
      [
        "sparse index type must be unsigned",
        (): boolean =>
          rejects(
            set(
              sparseDocument(),
              ["accessors", 0, "sparse", "indices", "componentType"],
              5122,
            ),
            "must be unsigned byte",
          ),
      ],
      [
        "sparse index range must fit",
        (): boolean =>
          rejects(
            set(
              sparseDocument(),
              ["accessors", 0, "sparse", "indices", "byteOffset"],
              12,
            ),
            "indices exceeds its bufferView",
          ),
      ],
      [
        "sparse value range must fit",
        (): boolean =>
          rejects(
            set(
              sparseDocument(),
              ["accessors", 0, "sparse", "values", "byteOffset"],
              4,
            ),
            "values exceeds its bufferView",
          ),
      ],
      [
        "matrix padding shapes",
        (): boolean =>
          accepts(matrixDocument(), (): Uint8Array => Buffer.alloc(56)),
      ],
    ];
    for (const [label, check] of cases)
      test(label, (): void => assert.ok(check()));
  });

  describe("refuses malformed humanoid skins and accessor fields", (): void => {
    const fields: readonly [label: string, path: JsonPath, value: unknown, diagnosis: string][] = [
      ["skin must be object", ["skins", 0], null, "skins[0] must be an object"],
      [
        "skin joints must be array",
        ["skins", 0, "joints"],
        null,
        "joints must be an array",
      ],
      ["skin needs joint", ["skins", 0, "joints"], [], "has no joints"],
      ["skin joint must resolve", ["skins", 0, "joints"], [9], "joints[0]"],
      [
        "humanoid joint shape",
        ["accessors", 1, "type"],
        "VEC3",
        "count-matched JOINTS_0 and normalized WEIGHTS_0",
      ],
      [
        "humanoid joint component",
        ["accessors", 1, "componentType"],
        5120,
        "count-matched JOINTS_0 and normalized WEIGHTS_0",
      ],
      [
        "humanoid weight shape",
        ["accessors", 2, "type"],
        "VEC3",
        "count-matched JOINTS_0 and normalized WEIGHTS_0",
      ],
      [
        "humanoid weight component",
        ["accessors", 2, "componentType"],
        5120,
        "count-matched JOINTS_0 and normalized WEIGHTS_0",
      ],
      [
        "humanoid weight u8 must normalize",
        ["accessors", 2, "normalized"],
        false,
        "count-matched JOINTS_0 and normalized WEIGHTS_0",
      ],
      [
        "humanoid joint count",
        ["accessors", 1, "count"],
        2,
        "count-matched JOINTS_0 and normalized WEIGHTS_0",
      ],
      [
        "humanoid weight count",
        ["accessors", 2, "count"],
        2,
        "count-matched JOINTS_0 and normalized WEIGHTS_0",
      ],
    ];
    for (const [label, field, value, diagnosis] of fields)
      test(label, (): void => {
        assert.ok(rejects(set(humanoidDocument(), field, value), diagnosis, "gltf-humanoid-v1"));
      });
  });

  describe("admits normalized skin weights and refuses invalid influences", (): void => {
    const cases: readonly [string, () => boolean][] = [
      [
        "humanoid needs hips",
        (): boolean =>
          rejects(
            humanoidChanged(["nodes", 1, "name"], "Spine"),
            "requires a skin and a normalized hips",
            "gltf-humanoid-v1",
          ),
      ],
      [
        "skin binding needs mesh",
        (): boolean =>
          rejects(
            humanoidChanged(["nodes", 0, "mesh"], undefined),
            "binds a skin without a render mesh",
            "gltf-humanoid-v1",
          ),
      ],
      [
        "humanoid needs bound primitive",
        (): boolean =>
          rejects(
            humanoidChanged(["nodes", 0, "skin"], undefined),
            "complete skin binding",
            "gltf-humanoid-v1",
          ),
      ],
      [
        "humanoid needs joint attribute",
        (): boolean =>
          rejects(
            humanoidChanged(
              ["meshes", 0, "primitives", 0, "attributes", "JOINTS_0"],
              undefined,
            ),
            "attributes.JOINTS_0",
            "gltf-humanoid-v1",
          ),
      ],
      [
        "humanoid needs weight attribute",
        (): boolean =>
          rejects(
            humanoidChanged(
              ["meshes", 0, "primitives", 0, "attributes", "WEIGHTS_0"],
              undefined,
            ),
            "attributes.WEIGHTS_0",
            "gltf-humanoid-v1",
          ),
      ],
      [
        "humanoid joint must stay inside skin",
        (): boolean =>
          rejectsHumanoidPayload((payload: Buffer): void => {
            payload[36] = 1;
          }, "cites joint 1 outside skin"),
      ],
      [
        "humanoid needs positive weight",
        (): boolean =>
          rejectsHumanoidPayload(
            (payload: Buffer): Buffer => payload.fill(0, 48, 60),
            "has no positive skin weight",
          ),
      ],
      [
        "skin accessor cannot be sparse",
        (): boolean =>
          rejects(
            humanoidChanged(["accessors", 1, "sparse"], {
              count: 1,
              indices: { bufferView: 1, componentType: 5121 },
              values: { bufferView: 1 },
            }),
            "Skin accessor 1 may not use sparse overrides",
            "gltf-humanoid-v1",
          ),
      ],
      [
        "humanoid u16 accessors",
        (): boolean => acceptsHumanoid(unsignedShortHumanoid()),
      ],
      ["humanoid float weights", (): boolean => acceptsHumanoid(floatWeightHumanoid())],
      [
        "humanoid negative float weight cannot be cancelled",
        (): boolean => {
          const fixture: {
            document: JsonObject;
            payload: Buffer;
          } = floatWeightHumanoid();
          // The sum is exactly one; it cannot certify each component's sign.
          fixture.payload.writeFloatLE(-0.25, 48);
          fixture.payload.writeFloatLE(1.25, 52);
          return rejects(
            fixture.document,
            "vertex 0 component 0 has negative skin weight -0.25",
            "gltf-humanoid-v1",
            (uri: string): Uint8Array | null =>
              uri === "human.bin" ? fixture.payload : null,
          );
        },
      ],
      [
        "humanoid normalized float weights",
        (): boolean => acceptsHumanoid(floatWeightHumanoid(true)),
      ],
      ["humanoid offset defaults", (): boolean => acceptsHumanoid(offsetHumanoid())],
      [
        "humanoid ignores unmapped aliases",
        (): boolean => acceptsHumanoid(aliasHumanoid()),
      ],
      [
        "path without extension",
        (): boolean =>
          throwsError(
            (): IAutoMovieExternalModelInspection =>
              AutoMovieIngestExternalModel.inspectBytes({
                path: "public/models/matrix",
                bytes: Buffer.from(JSON.stringify(baseDocument()), "utf8"),
                profile: "gltf-static-v1",
              }),
            "must end in .gltf, .glb, or .vrm",
          ),
      ],
    ];
    for (const [label, check] of cases)
      test(label, (): void => assert.ok(check()));
  });

  describe("validates VRM versioned humanoid metadata and maps legacy thumbs", (): void => {
    const cases: readonly [string, () => boolean][] = [
      ["vrm one", (): boolean => Boolean(inspectVrm(vrm1()))],
      ["vrm zero", (): boolean => Boolean(inspectVrm(vrm0()))],
      [
        "vrm one unknown bone",
        (): boolean =>
          throwsError(
            (): unknown =>
              inspectVrm(
                set(
                  vrm1(),
                  ["extensions", "VRMC_vrm", "humanoid", "humanBones", "tail"],
                  { node: 1 },
                ),
              ),
            "unknown humanoid bone",
          ),
      ],
      [
        "vrm one bone must be object",
        (): boolean =>
          throwsError(
            (): unknown =>
              inspectVrm(
                set(
                  vrm1(),
                  ["extensions", "VRMC_vrm", "humanoid", "humanBones", "hips"],
                  null,
                ),
              ),
            "humanBones.hips must be an object",
          ),
      ],
      [
        "vrm one node must resolve",
        (): boolean =>
          throwsError(
            (): unknown =>
              inspectVrm(
                set(
                  vrm1(),
                  [
                    "extensions",
                    "VRMC_vrm",
                    "humanoid",
                    "humanBones",
                    "hips",
                    "node",
                  ],
                  9,
                ),
              ),
            "does not resolve to a node",
          ),
      ],
      ...[
        ["vrm one node must be a number", "1"],
        ["vrm one node must be a safe integer", 1.5],
        ["vrm one node must be nonnegative", -1],
      ].map(([name, node]: unknown[]): [string, () => boolean] => [
        name as string,
        (): boolean =>
          throwsError(
            (): unknown =>
              inspectVrm(
                set(
                  vrm1(),
                  [
                    "extensions",
                    "VRMC_vrm",
                    "humanoid",
                    "humanBones",
                    "hips",
                    "node",
                  ],
                  node,
                ),
              ),
            "does not resolve to a node",
          ),
      ]),
      [
        "vrm zero bone must be string",
        (): boolean =>
          throwsError(
            (): unknown =>
              inspectVrm(
                set(
                  vrm0(),
                  ["extensions", "VRM", "humanoid", "humanBones", 0, "bone"],
                  1,
                ),
              ),
            "unknown, duplicate or dangling",
          ),
      ],
      [
        "vrm zero bone must be known",
        (): boolean =>
          throwsError(
            (): unknown =>
              inspectVrm(
                set(
                  vrm0(),
                  ["extensions", "VRM", "humanoid", "humanBones", 0, "bone"],
                  "tail",
                ),
              ),
            "unknown, duplicate or dangling",
          ),
      ],
      [
        "vrm zero node must resolve",
        (): boolean =>
          throwsError(
            (): unknown =>
              inspectVrm(
                set(
                  vrm0(),
                  ["extensions", "VRM", "humanoid", "humanBones", 0, "node"],
                  9,
                ),
              ),
            "unknown, duplicate or dangling",
          ),
      ],
      [
        "vrm zero bone must be unique",
        (): boolean =>
          throwsError(
            (): unknown =>
              inspectVrm(
                set(
                  vrm0(),
                  ["extensions", "VRM", "humanoid", "humanBones"],
                  [
                    { bone: "hips", node: 1 },
                    { bone: "hips", node: 1 },
                  ],
                ),
              ),
            "unknown, duplicate or dangling",
          ),
      ],
      [
        "vrm zero thumb names migrate to vrm one",
        (): boolean => {
          const document: JsonObject = vrm0();
          document.nodes = [
            { mesh: 0, skin: 0 },
            { name: "Hips" },
            { name: "ThumbBase" },
            { name: "ThumbMiddle" },
            { name: "ThumbTip" },
          ];
          set(
            document,
            ["extensions", "VRM", "humanoid", "humanBones"],
            [
              { bone: "hips", node: 1 },
              { bone: "leftThumbProximal", node: 2 },
              { bone: "leftThumbIntermediate", node: 3 },
              { bone: "leftThumbDistal", node: 4 },
            ],
          );
          const inspected: {
            humanoidBones: { bone: string; node: number }[];
          } = inspectVrm(document) as {
            humanoidBones: { bone: string; node: number }[];
          };
          return (
            JSON.stringify(
              inspected.humanoidBones.map(
                ({
                  bone,
                  node,
                }: {
                  bone: string;
                  node: number;
                }): [string, number] => [bone, node],
              ),
            ) ===
            JSON.stringify([
              ["hips", 1],
              ["leftThumbMetacarpal", 2],
              ["leftThumbProximal", 3],
              ["leftThumbDistal", 4],
            ])
          );
        },
      ],
      [
        "vrm metadata is required",
        (): boolean =>
          throwsError(
            (): unknown => inspectVrm(humanoidDocument()),
            "requires a GLB/VRM container with VRM",
          ),
      ],
    ];
    for (const [label, check] of cases)
      test(label, (): void => assert.ok(check()));
  });
});

function accepts(
  document: unknown,
  resolver: (uri: string) => Uint8Array | null = resolveOnlyBuffer,
): boolean {
  inspect(document, "gltf-static-v1", resolver);
  return true;
}

function acceptsGlb(document: unknown, bin: Buffer | null): boolean {
  inspectGlb(document, bin);
  return true;
}

function acceptsHumanoid(fixture: {
  document: JsonObject;
  payload: Buffer;
}): boolean {
  inspect(
    fixture.document,
    "gltf-humanoid-v1",
    (uri: string): Uint8Array | null =>
      uri === "human.bin" ? fixture.payload : null,
  );
  return true;
}

function aliasHumanoid(): {
  document: JsonObject;
  payload: Buffer;
} {
  const document: JsonObject = humanoidDocument();
  document.nodes = [
    { mesh: 0, skin: 0 },
    { name: "Hips" },
    {},
    { name: "Pelvis" },
  ];
  set(document, ["skins", 0, "joints"], [1, 2, 3]);
  return { document, payload: humanoidPayload() };
}

function baseDocument(): JsonObject {
  return {
    asset: { version: "2.0" },
    buffers: [{ byteLength: 12, uri: "mesh.bin" }],
    bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: 12 }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 1, type: "VEC3" }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
    nodes: [{ mesh: 0 }],
    scenes: [{ nodes: [0] }],
  };
}

function changed(
  path: JsonPath,
  value: unknown,
): JsonObject {
  return set(baseDocument(), path, value);
}

function dataDocument(uri: string): JsonObject {
  return changed(["buffers", 0, "uri"], uri);
}

function embeddedDocument(
  byteLength: number = 12,
): JsonObject {
  const document: JsonObject = baseDocument();
  document.buffers = [{ byteLength }];
  document.bufferViews = [{ buffer: 0, byteLength: 4 }];
  document.accessors = [
    { bufferView: 0, componentType: 5126, count: 1, type: "SCALAR" },
  ];
  return document;
}

type JsonObject = Record<string, unknown>;

function floatWeightHumanoid(normalized: boolean = false): {
  document: JsonObject;
  payload: Buffer;
} {
  const document: JsonObject = humanoidDocument();
  document.buffers = [{ byteLength: 96, uri: "human.bin" }];
  document.bufferViews = [
    { buffer: 0, byteLength: 36 },
    { buffer: 0, byteOffset: 36, byteLength: 12 },
    { buffer: 0, byteOffset: 48, byteLength: 48 },
  ];
  set(document, ["accessors", 2, "componentType"], 5126);
  set(document, ["accessors", 2, "normalized"], normalized);
  const payload: Buffer = Buffer.alloc(96);
  for (let vertex: number = 0; vertex < 3; ++vertex)
    payload.writeFloatLE(1, 48 + vertex * 16);
  return { document, payload };
}

function glb(document: unknown, bin: Buffer | null): Buffer {
  return encodeGlbFixture(JSON.stringify(document), bin);
}

function humanoidChanged(
  path: JsonPath,
  value: unknown,
): JsonObject {
  return set(humanoidDocument(), path, value);
}

function humanoidDocument(): JsonObject {
  return {
    asset: { version: "2.0" },
    buffers: [{ byteLength: 60, uri: "human.bin" }],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: 36 },
      { buffer: 0, byteOffset: 36, byteLength: 12 },
      { buffer: 0, byteOffset: 48, byteLength: 12 },
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: 3, type: "VEC3" },
      { bufferView: 1, componentType: 5121, count: 3, type: "VEC4" },
      {
        bufferView: 2,
        componentType: 5121,
        normalized: true,
        count: 3,
        type: "VEC4",
      },
    ],
    meshes: [
      {
        primitives: [
          { attributes: { POSITION: 0, JOINTS_0: 1, WEIGHTS_0: 2 } },
        ],
      },
    ],
    nodes: [{ mesh: 0, skin: 0 }, { name: "Hips" }],
    skins: [{ joints: [1] }],
    scenes: [{ nodes: [0, 1] }],
  };
}

function humanoidPayload(): Buffer {
  const payload: Buffer = Buffer.alloc(60);
  for (let vertex: number = 0; vertex < 3; ++vertex)
    payload[48 + vertex * 4] = 255;
  return payload;
}

function humanoidResolver(uri: string): Uint8Array | null {
  return uri === "human.bin" ? humanoidPayload() : null;
}

function inspect(
  document: unknown,
  profile: string = "gltf-static-v1",
  resolver: (uri: string) => Uint8Array | null = resolveOnlyBuffer,
): IAutoMovieExternalModelInspection {
  return AutoMovieIngestExternalModel.inspectBytes({
    path: "public/models/matrix.gltf",
    bytes: Buffer.from(JSON.stringify(document), "utf8"),
    profile,
    resolveResource: resolver,
  });
}

function inspectGlb(
  document: unknown,
  bin: Buffer | null,
  resolver?: (uri: string) => Uint8Array | null,
): IAutoMovieExternalModelInspection {
  return AutoMovieIngestExternalModel.inspectBytes({
    path: "public/models/matrix.glb",
    bytes: glb(document, bin),
    profile: "gltf-static-v1",
    resolveResource: resolver,
  });
}

function matrixDocument(): JsonObject {
  const document: JsonObject = baseDocument();
  document.buffers = [{ byteLength: 56, uri: "matrix.bin" }];
  document.bufferViews = [
    { buffer: 0, byteOffset: 0, byteLength: 12 },
    { buffer: 0, byteOffset: 12, byteLength: 8 },
    { buffer: 0, byteOffset: 20, byteLength: 12 },
    { buffer: 0, byteOffset: 32, byteLength: 24 },
  ];
  document.accessors = [
    { bufferView: 0, componentType: 5126, count: 1, type: "VEC3" },
    { bufferView: 1, componentType: 5121, count: 1, type: "MAT2" },
    { bufferView: 2, componentType: 5121, count: 1, type: "MAT3" },
    { bufferView: 3, componentType: 5123, count: 1, type: "MAT3" },
  ];
  return document;
}

function offsetHumanoid(): {
  document: JsonObject;
  payload: Buffer;
} {
  const fixture: { document: JsonObject; payload: Buffer } =
    unsignedShortHumanoid();
  set(fixture.document, ["bufferViews", 1, "byteOffset"], undefined);
  set(fixture.document, ["accessors", 1, "byteOffset"], 0);
  set(fixture.document, ["accessors", 2, "byteOffset"], 0);
  return fixture;
}

function rejects(
  document: unknown,
  message: string,
  profile: string = "gltf-static-v1",
  resolver?: (uri: string) => Uint8Array | null,
): boolean {
  return throwsError(
    (): IAutoMovieExternalModelInspection =>
      inspect(
        document,
        profile,
        resolver ??
          (profile === "gltf-humanoid-v1"
            ? humanoidResolver
            : resolveOnlyBuffer),
      ),
    message,
  );
}

function rejectsGlb(
  document: unknown,
  bin: Buffer | null,
  message: string,
  resolver?: (uri: string) => Uint8Array | null,
): boolean {
  return throwsError(
    (): IAutoMovieExternalModelInspection =>
      inspectGlb(document, bin, resolver),
    message,
  );
}

function rejectsHumanoidPayload(
  mutate: (payload: Buffer) => void,
  message: string,
): boolean {
  const payload: Buffer = humanoidPayload();
  mutate(payload);
  return rejects(
    humanoidDocument(),
    message,
    "gltf-humanoid-v1",
    (uri: string): Uint8Array | null => (uri === "human.bin" ? payload : null),
  );
}

function resolveOnlyBuffer(uri: string): Uint8Array | null {
  return uri === "mesh.bin" ? Buffer.alloc(12) : null;
}

function set(
  document: JsonObject,
  path: JsonPath,
  value: unknown,
): JsonObject {
  let cursor: unknown = document;
  for (const part of path.slice(0, -1))
    cursor = Array.isArray(cursor)
      ? cursor[part as number]
      : (cursor as JsonObject)[part];
  const last: number | string = path[path.length - 1]!;
  if (Array.isArray(cursor)) cursor[last as number] = value;
  else (cursor as JsonObject)[last] = value;
  return document;
}

function sparseDocument(): JsonObject {
  const document: JsonObject = baseDocument();
  document.bufferViews = [
    { buffer: 0, byteOffset: 0, byteLength: 12 },
    { buffer: 0, byteOffset: 0, byteLength: 12 },
  ];
  document.accessors = [
    {
      componentType: 5126,
      count: 1,
      type: "VEC3",
      sparse: {
        count: 1,
        indices: { bufferView: 0, componentType: 5121 },
        values: { bufferView: 1 },
      },
    },
  ];
  return document;
}

function unsignedShortHumanoid(): {
  document: JsonObject;
  payload: Buffer;
} {
  const document: JsonObject = humanoidDocument();
  document.buffers = [{ byteLength: 84, uri: "human.bin" }];
  document.bufferViews = [
    { buffer: 0, byteLength: 36 },
    { buffer: 0, byteOffset: 36, byteLength: 24 },
    { buffer: 0, byteOffset: 60, byteLength: 24 },
  ];
  set(document, ["accessors", 1, "componentType"], 5123);
  set(document, ["accessors", 2, "componentType"], 5123);
  const payload: Buffer = Buffer.alloc(84);
  for (let vertex: number = 0; vertex < 3; ++vertex)
    payload.writeUInt16LE(65535, 60 + vertex * 8);
  return { document, payload };
}

function inspectVrm(document: JsonObject): unknown {
  return AutoMovieIngestExternalModel.inspectBytes({
    path: "public/models/human.vrm",
    bytes: glb(document, null),
    profile: "vrm-humanoid-v1",
    resolveResource: humanoidResolver,
  });
}

function vrm1(): JsonObject {
  const document: JsonObject = humanoidDocument();
  document.extensions = {
    VRMC_vrm: { humanoid: { humanBones: { hips: { node: 1 } } } },
  };
  return document;
}

function vrm0(): JsonObject {
  const document: JsonObject = humanoidDocument();
  document.extensions = {
    VRM: { humanoid: { humanBones: [{ bone: "hips", node: 1 }] } },
  };
  return document;
}
