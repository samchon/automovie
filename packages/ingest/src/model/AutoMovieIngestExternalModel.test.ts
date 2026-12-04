import type { IAutoMovieExternalModelInspection } from "@automovie/interface";

import { test12ValuesClose } from "../../../../test/src/features/internal/test12ValuesClose";
import { throwsError } from "../../../../test/src/features/internal/throwsError";
import {
  encodeGlbFixture,
} from "../../../../tooling/test-runner/src/support/ingest/encodeGlbFixture";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieIngestExternalModel } from "../index";

describe("AutoMovieIngestExternalModel.inspectBytes", (): void => {
  test("resolves model inventory, container profiles and resident sidecars", (): void => {
    const source: ReturnType<typeof modelDocument> = modelDocument();
    const gltf: Buffer<ArrayBuffer> = Buffer.from(JSON.stringify(source), "utf8");
    const inspection: IAutoMovieExternalModelInspection =
      AutoMovieIngestExternalModel.inspectBytes({
        path: "public/models/actor.gltf",
        bytes: gltf,
        profile: "gltf-static-v1",
        resolveResource: (uri: string): Buffer<ArrayBufferLike> | null =>
          uri === "actor.bin"
            ? modelPayload()
            : uri === "actor.png"
              ? Buffer.from([1])
              : null,
      });
    assert.ok(
      test12ValuesClose(inspection, {
        profile: "gltf-static-v1",
        format: "gltf",
        version: "2.0",
        counts: { nodes: 2, meshes: 1, skins: 1, animations: 0 },
        extensions: [],
        resources: [
          { uri: "actor.bin", kind: "buffer", byteLength: 60 },
          { uri: "actor.png", kind: "image", byteLength: null },
        ],
        humanoidBones: [],
      }),
      "glTF inventory",
    );

    const vrm: Buffer<ArrayBufferLike> = glb({
      ...source,
      extensionsUsed: ["VRMC_vrm"],
      extensions: {
        VRMC_vrm: {
          specVersion: "1.0",
          humanoid: { humanBones: { hips: { node: 1 } } },
        },
      },
    });
    assert.ok(
      AutoMovieIngestExternalModel.inspectBytes({
        path: "public/models/actor.vrm",
        bytes: vrm,
        profile: "vrm-humanoid-v1",
        resolveResource: (uri: string): Buffer<ArrayBufferLike> | null =>
          uri === "actor.bin"
            ? modelPayload()
            : uri === "actor.png"
              ? Buffer.from([1])
              : null,
      }).format === "vrm",
      "VRM container/profile is parsed from resident bytes",
    );
    function inspectStaticGlb(
      paddingByte: number,
    ): IAutoMovieExternalModelInspection {
      return AutoMovieIngestExternalModel.inspectBytes({
        path: "public/models/actor.glb",
        bytes: glb(source, paddingByte),
        profile: "gltf-static-v1",
        resolveResource: (uri: string): Buffer<ArrayBufferLike> | null =>
          uri === "actor.bin"
            ? modelPayload()
            : uri === "actor.png"
              ? Buffer.from([1])
              : null,
      });
    }
    assert.ok(
      test12ValuesClose(inspectStaticGlb(0x20).format, "glb"),
      "GLB JSON chunks accept mandatory space padding",
    );
    let nulPaddingError: string | null = null;
    try {
      inspectStaticGlb(0x00);
    } catch (error) {
      nulPaddingError = error instanceof Error ? error.message : String(error);
    }
    assert.ok(
      nulPaddingError?.startsWith("External model JSON is invalid:") === true,
      "GLB JSON chunks reject NUL instead of mandatory space padding",
    );
    assert.ok(
      AutoMovieIngestExternalModel.inspectBytes({
        path: "public/models/actor.gltf",
        bytes: gltf,
        profile: "gltf-humanoid-v1",
        resolveResource: (uri: string): Buffer<ArrayBufferLike> | null =>
          uri === "actor.bin"
            ? modelPayload()
            : uri === "actor.png"
              ? Buffer.from([1])
              : null,
      }).humanoidBones.some(
        (mapping: {
          bone: import("@automovie/interface").AutoMovieHumanoidBone;
          node: number;
          weighted: boolean;
        }): boolean =>
          mapping.bone === "hips" && mapping.node === 1 && mapping.weighted,
      ),
      "humanoid glTF profile resolves a skin joint",
    );
  });

  test("refuses missing rig or resident bytes and zero skin influences", (): void => {
    const source: ReturnType<typeof modelDocument> = modelDocument();
    const gltf: Buffer<ArrayBuffer> = Buffer.from(JSON.stringify(source), "utf8");

    const cases: readonly [label: string, check: () => boolean][] = [
      [
        "missing humanoid rig",
        (): boolean =>
          throwsError(
            (): IAutoMovieExternalModelInspection =>
              AutoMovieIngestExternalModel.inspectBytes({
                path: "public/models/actor.gltf",
                bytes: Buffer.from(
                  JSON.stringify({
                    ...source,
                    nodes: [{ mesh: 0, name: "Actor" }],
                    skins: undefined,
                    scenes: [{ nodes: [0] }],
                  }),
                ),
                profile: "gltf-humanoid-v1",
                resolveResource: (uri: string): Buffer<ArrayBufferLike> =>
                  uri === "actor.bin" ? modelPayload() : Buffer.from([1]),
              }),
            'Profile "gltf-humanoid-v1" requires a skin and a normalized hips/pelvis joint.',
          ),
      ],
      [
        "short buffer sidecar",
        (): boolean =>
          throwsError(
            (): IAutoMovieExternalModelInspection =>
              AutoMovieIngestExternalModel.inspectBytes({
                path: "public/models/actor.gltf",
                bytes: gltf,
                profile: "gltf-static-v1",
                resolveResource: (uri: string): Buffer<ArrayBuffer> =>
                  uri === "actor.bin" ? Buffer.alloc(1) : Buffer.from([1]),
              }),
            'External buffer "actor.bin" has 1 bytes, not declared byteLength 60.',
          ),
      ],
      [
        "missing bin payload",
        (): boolean =>
          throwsError(
            (): IAutoMovieExternalModelInspection =>
              AutoMovieIngestExternalModel.inspectBytes({
                path: "public/models/actor.glb",
                bytes: glb({
                  ...source,
                  buffers: [{ byteLength: 60 }],
                  images: [],
                }),
                profile: "gltf-static-v1",
              }),
            "buffers[0] declares 60 bytes but the GLB has no BIN chunk.",
          ),
      ],
      [
        "zero skin influences",
        (): boolean =>
          throwsError(
            (): IAutoMovieExternalModelInspection =>
              AutoMovieIngestExternalModel.inspectBytes({
                path: "public/models/actor.gltf",
                bytes: gltf,
                profile: "gltf-humanoid-v1",
                resolveResource: (uri: string): Buffer<ArrayBuffer> =>
                  uri === "actor.bin" ? Buffer.alloc(60) : Buffer.from([1]),
              }),
            "Skinned primitive 0:0 vertex 0 has no positive skin weight.",
          ),
      ],
    ];
    for (const [label, check] of cases) assert.ok(check(), label);
  });

  test("refuses malformed GLB headers, chunks, profiles and paths", (): void => {
    const accepted: ReturnType<typeof AutoMovieIngestExternalModel.inspectBytes> =
      AutoMovieIngestExternalModel.inspectBytes({
        path: "public/models/actor.glb",
        bytes: container({}),
        profile: "gltf-static-v1",
      });
    assert.ok(
      accepted.format === "glb" &&
        accepted.counts.meshes === 1 &&
        accepted.counts.nodes === 1,
      "container control reaches static mesh admission",
    );
    const invalidUtf8: Uint8Array = container({});
    invalidUtf8[21] = 0xff;
    const malformed: readonly [string, Uint8Array, RegExp][] = [
      ["short header", Buffer.alloc(19), /shorter than its mandatory header/],
      ["wrong magic", container({ magic: 0x12345678 }), /invalid magic value/],
      ["version 1", container({ version: 1 }), /container version 2 is supported/],
      [
        "declared length",
        container({ declaredLength: 999 }),
        /declared length does not match resident bytes/,
      ],
      ["empty JSON chunk", container({ jsonLength: 0 }), /not one aligned JSON chunk/],
      ["unaligned JSON chunk", container({ jsonLength: 13 }), /not one aligned JSON chunk/],
      [
        "first chunk type",
        container({ jsonChunkType: 0x004e4942 }),
        /not one aligned JSON chunk/,
      ],
      ["overlong JSON chunk", container({ jsonLength: 4096 }), /not one aligned JSON chunk/],
      ["short trailing header", container({ trailingBytes: 4 }), /truncated chunk header/],
      [
        "unaligned trailing chunk",
        container({ binChunks: [{ length: 6, type: 0x004e4942 }] }),
        /unaligned or truncated chunk/,
      ],
      [
        "trailing chunk type",
        container({ binChunks: [{ length: 4, type: 0x4e4f534a }] }),
        /only one optional BIN chunk/,
      ],
      [
        "duplicate BIN chunk",
        container({
          binChunks: [
            { length: 4, type: 0x004e4942 },
            { length: 4, type: 0x004e4942 },
          ],
        }),
        /only one optional BIN chunk/,
      ],
      ["invalid UTF-8", invalidUtf8, /JSON is invalid/],
    ];
    for (const [label, bytes, diagnosis] of malformed)
      assert.throws(
        (): IAutoMovieExternalModelInspection =>
          AutoMovieIngestExternalModel.inspectBytes({
            path: "public/models/actor.glb",
            bytes,
            profile: "gltf-static-v1",
          }),
        diagnosis,
        label,
      );
    assert.throws(
      (): IAutoMovieExternalModelInspection =>
        AutoMovieIngestExternalModel.inspectBytes({
          path: "public/models/actor.glb",
          bytes: container({}),
          profile: "sculpt-v9",
        }),
      /Unsupported external-model ingest profile/,
    );
    assert.throws(
      (): IAutoMovieExternalModelInspection =>
        AutoMovieIngestExternalModel.inspectBytes({
          path: "public/models/actor.fbx",
          bytes: container({}),
          profile: "gltf-static-v1",
        }),
      /must end in \.gltf, \.glb, or \.vrm/,
    );
  });

  test("returns authored motion nodes and rest transforms", (): void => {
    const inspected: IAutoMovieExternalModelInspection = inspect(motionFixture());
    assert.ok(
      test12ValuesClose(
        {
          interpretation: inspected.motion?.interpretation,
          nodes: inspected.motion?.nodes,
          nodeIds: inspected.motion?.nodeIds,
        },
        {
          interpretation: "gltf-2.0-meter-right-handed-y-up",
          nodes: [
            {
              id: "node_0",
              index: 0,
              name: null,
              parent: "node_1",
              transform: {
                translation: { x: 0, y: 0.5, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
                scale: { x: 1, y: 1, z: 1 },
              },
            },
            {
              id: "node_1",
              index: 1,
              name: null,
              parent: "node_2",
              transform: {
                translation: { x: 0, y: 0, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
                scale: { x: 1, y: 1, z: 1 },
              },
            },
            {
              id: "node_2",
              index: 2,
              name: "Root",
              parent: null,
              transform: {
                translation: { x: 1, y: 2, z: 3 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
                scale: { x: 2, y: 3, z: 4 },
              },
            },
          ],
          nodeIds: ["node_0", "node_1", "node_2"],
        },
      ),
      "canonical motion node facts",
    );
  });

  test("refuses invalid motion parent links and transforms", (): void => {
    const cases: readonly [label: string, check: () => boolean][] = [
      [
        "parent index must resolve",
        (): boolean =>
          rejects(
            (nodes: MotionNode[]): number[] => (nodes[0]!.children = [99]),
            "children[0] does not resolve",
          ),
      ],
      [
        "node must have one parent",
        (): boolean =>
          rejects(
            (nodes: MotionNode[]): number[] => (nodes[0]!.children = [1]),
            "has multiple parents",
          ),
      ],
      [
        "node hierarchy must be acyclic",
        (): boolean =>
          rejects(
            (nodes: MotionNode[]): number[] => (nodes[0]!.children = [2]),
            "belongs to a parent cycle",
          ),
      ],
      [
        "node matrix is refused",
        (): boolean =>
          rejects(
            (nodes: MotionNode[]): number[] =>
              (nodes[0]!.matrix = [
                1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1,
              ]),
            ".matrix is unsupported",
          ),
      ],
      [
        "node name must be string",
        (): boolean =>
          rejects(
            (nodes: MotionNode[]): number => (nodes[1]!.name = 7),
            ".name must be a string",
          ),
      ],
      [
        "translation must be an array",
        (): boolean =>
          rejects(
            (nodes: MotionNode[]): {} => (nodes[0]!.translation = {}),
            "must contain exactly 3 numbers",
          ),
      ],
      [
        "translation must have three components",
        (): boolean =>
          rejects(
            (nodes: MotionNode[]): number[] =>
              (nodes[0]!.translation = [0, 0]),
            "must contain exactly 3 numbers",
          ),
      ],
      [
        "translation must be numeric",
        (): boolean =>
          rejects(
            (nodes: MotionNode[]): (number | null)[] =>
              (nodes[0]!.translation = [0, null, 0]),
            ".translation[1] must be a number",
          ),
      ],
      [
        "scale must be positive",
        (): boolean =>
          rejects(
            (nodes: MotionNode[]): number[] => (nodes[0]!.scale = [1, 0, 1]),
            ".scale must contain only positive values",
          ),
      ],
      [
        "rotation must be unit",
        (): boolean =>
          rejects(
            (nodes: MotionNode[]): number[] =>
              (nodes[0]!.rotation = [0, 0, 0, 2]),
            ".rotation must be a unit quaternion",
          ),
      ],
    ];
    for (const [label, check] of cases) assert.ok(check(), label);
  });

  test("accepts valid deep JSON and refuses malformed or duplicate member names", (): void => {
    const duplicateFixture: ReturnType<typeof motionFixture> = motionFixture();
    const source: string = JSON.stringify(duplicateFixture.document);
    const rootDuplicate: string =
      JSON.stringify({ asset: { version: "1.0" } }).slice(0, -1) +
      `,${source.slice(1)}`;
    const escapedDuplicate: string = source.replace(
      '"asset":',
      '"\\u0061sset":{"version":"1.0"},"asset":',
    );
    const nestedDuplicate: string = source.replace(
      '"asset":',
      '"extras":{"owner":"left","owner":"right"},"asset":',
    );
    const arrayElementDuplicate: string = source.replace(
      '"asset":',
      '"extras":{"list":[1,{"k":1,"k":2}]},"asset":',
    );
    const depth: number = 100_000;
    const deepNesting: string = source.replace(
      '"asset":',
      `"extras":${"[".repeat(depth)}${"]".repeat(depth)},"asset":`,
    );
    const deepDuplicate: string = source.replace(
      '"asset":',
      `"extras":${'{"k":'.repeat(depth)}{"d":1,"d":2}${"}".repeat(depth)},"asset":`,
    );
    const trickyStrings: string = source.replace(
      '"asset":',
      '"extras":{"note":"{\\"a\\":[1,{\\"b\\":2}]}","q\\"uote":"]}","\\u007b":" , "},"asset":',
    );
    const cases: readonly [label: string, check: () => boolean][] = [
      [
        "json root duplicate",
        (): boolean =>
          throwsError(
            (): IAutoMovieExternalModelInspection =>
              inspectSource(rootDuplicate, "public/motion/duplicate.gltf"),
            'duplicate member "asset"',
          ),
      ],
      [
        "json syntax",
        (): boolean =>
          throwsError(
            (): IAutoMovieExternalModelInspection =>
              inspectSource('{"asset":', "public/motion/invalid.gltf"),
            "External model JSON is invalid",
          ),
      ],
      [
        "json whitespace",
        (): true => {
          inspectSource(` \n${source}\n`, "public/motion/whitespace.gltf");
          return true;
        },
      ],
      [
        "json escaped duplicate",
        (): boolean =>
          throwsError(
            (): IAutoMovieExternalModelInspection =>
              inspectSource(escapedDuplicate, "public/motion/escaped.gltf"),
            'duplicate member "asset"',
          ),
      ],
      [
        "json nested duplicate",
        (): boolean =>
          throwsError(
            (): IAutoMovieExternalModelInspection =>
              inspectSource(nestedDuplicate, "public/motion/nested.gltf"),
            'duplicate member "owner"',
          ),
      ],
      [
        "json array element duplicate",
        (): boolean =>
          throwsError(
            (): IAutoMovieExternalModelInspection =>
              inspectSource(
                arrayElementDuplicate,
                "public/motion/array.gltf",
              ),
            'duplicate member "k"',
          ),
      ],
      [
        "json braces and escapes inside strings are not structure",
        (): true => {
          inspectSource(trickyStrings, "public/motion/tricky.gltf");
          return true;
        },
      ],
      [
        "json deep nesting is accepted",
        (): true => {
          inspectSource(deepNesting, "public/motion/deep.gltf");
          return true;
        },
      ],
      [
        "json deep duplicate",
        (): boolean =>
          throwsError(
            (): IAutoMovieExternalModelInspection =>
              inspectSource(deepDuplicate, "public/motion/deep.gltf"),
            'duplicate member "d"',
          ),
      ],
      [
        "glb root duplicate",
        (): boolean =>
          throwsError(
            (): IAutoMovieExternalModelInspection =>
              inspectSource(
                motionGlb(rootDuplicate),
                "public/motion/duplicate.glb",
              ),
            'duplicate member "asset"',
          ),
      ],
    ];
    for (const [label, check] of cases) assert.ok(check(), label);
  });
});

function modelDocument(): {
  asset: { version: string };
  buffers: { byteLength: number; uri: string }[];
  bufferViews: { buffer: number; byteOffset: number; byteLength: number }[];
  accessors: (
    | {
        bufferView: number;
        componentType: number;
        count: number;
        type: string;
        normalized?: undefined;
      }
    | {
        bufferView: number;
        componentType: number;
        normalized: boolean;
        count: number;
        type: string;
      }
  )[];
  images: { uri: string }[];
  meshes: {
    primitives: {
      attributes: { POSITION: number; JOINTS_0: number; WEIGHTS_0: number };
    }[];
  }[];
  nodes: (
    | { mesh: number; skin: number; name: string }
    | { name: string; mesh?: undefined; skin?: undefined }
  )[];
  skins: { joints: number[] }[];
  scenes: { nodes: number[] }[];
} {
  return {
    asset: { version: "2.0" },
    buffers: [{ byteLength: 60, uri: "actor.bin" }],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: 36 },
      { buffer: 0, byteOffset: 36, byteLength: 12 },
      { buffer: 0, byteOffset: 48, byteLength: 12 },
    ],
    accessors: [
      {
        bufferView: 0,
        componentType: 5126,
        count: 3,
        type: "VEC3",
      },
      {
        bufferView: 1,
        componentType: 5121,
        count: 3,
        type: "VEC4",
      },
      {
        bufferView: 2,
        componentType: 5121,
        normalized: true,
        count: 3,
        type: "VEC4",
      },
    ],
    images: [{ uri: "actor.png" }],
    meshes: [
      {
        primitives: [
          { attributes: { POSITION: 0, JOINTS_0: 1, WEIGHTS_0: 2 } },
        ],
      },
    ],
    nodes: [{ mesh: 0, skin: 0, name: "Actor" }, { name: "Hips" }],
    skins: [{ joints: [1] }],
    scenes: [{ nodes: [0, 1] }],
  };
}

function modelPayload(): Buffer {
  const bytes: Buffer<ArrayBuffer> = Buffer.alloc(60);
  for (let vertex: number = 0; vertex < 3; ++vertex)
    bytes[48 + vertex * 4] = 255;
  return bytes;
}

function glb(document: object, paddingByte: number = 0x20): Buffer {
  return encodeGlbFixture(JSON.stringify(document), null, paddingByte, 1);
}

/**
 * A real static-profile control: one nondegenerate triangle with resident
 * little-endian POSITION bytes and one mesh instance.
 */
function document(): object {
  const positions: Buffer = Buffer.alloc(36);
  positions.writeFloatLE(1, 12);
  positions.writeFloatLE(1, 28);
  return {
    asset: { version: "2.0" },
    buffers: [
      {
        byteLength: 36,
        uri: `data:application/octet-stream;base64,${positions.toString("base64")}`,
      },
    ],
    bufferViews: [{ buffer: 0, byteLength: 36 }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: "VEC3" }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
    nodes: [{ name: "root", mesh: 0 }],
  };
}

/** Build a GLB around one JSON chunk, with every header field addressable. */
const container: (props: {
  binChunks?: readonly { length: number; type: number }[];
  declaredLength?: number;
  jsonChunkType?: number;
  jsonLength?: number;
  magic?: number;
  /** Bytes after the last chunk, counted in the declared length. */ trailingBytes?: number;
  version?: number;
}) => Buffer = (props: {
  binChunks?: readonly { length: number; type: number }[];
  declaredLength?: number;
  jsonChunkType?: number;
  jsonLength?: number;
  magic?: number;
  /** Bytes after the last chunk, counted in the declared length. */
  trailingBytes?: number;
  version?: number;
}): Buffer => {
  const source: Buffer<ArrayBuffer> = Buffer.from(
    JSON.stringify(document()),
    "utf8",
  );
  const json: Buffer<ArrayBuffer> = Buffer.concat([
    source,
    Buffer.alloc(4 - (source.length % 4), 0x20),
  ]);
  const trailing: number = (props.binChunks ?? []).reduce(
    (total: number, chunk: { length: number; type: number }): number =>
      total + 8 + chunk.length,
    0,
  );
  const output: Buffer<ArrayBuffer> = Buffer.alloc(
    20 + json.length + trailing + (props.trailingBytes ?? 0),
  );
  output.writeUInt32LE(props.magic ?? 0x46546c67, 0);
  output.writeUInt32LE(props.version ?? 2, 4);
  output.writeUInt32LE(props.declaredLength ?? output.length, 8);
  output.writeUInt32LE(props.jsonLength ?? json.length, 12);
  output.writeUInt32LE(props.jsonChunkType ?? 0x4e4f534a, 16);
  json.copy(output, 20);
  let cursor: number = 20 + json.length;
  for (const chunk of props.binChunks ?? []) {
    output.writeUInt32LE(chunk.length, cursor);
    output.writeUInt32LE(chunk.type, cursor + 4);
    cursor += 8 + chunk.length;
  }
  return output;
};

type MotionDocument = ReturnType<typeof motionDocument>;

type MotionNode = Record<string, unknown>;

function inspect(
  fixture: ReturnType<typeof motionFixture>,
): IAutoMovieExternalModelInspection {
  return inspectSource(
    fixture.bytes,
    "public/motion/grounded.gltf",
    fixture.payload,
  );
}

function inspectSource(
  bytes: Uint8Array | string,
  path: string,
  payload: Uint8Array = motionFixture().payload,
): IAutoMovieExternalModelInspection {
  return AutoMovieIngestExternalModel.inspectBytes({
    path,
    bytes: typeof bytes === "string" ? Buffer.from(bytes, "utf8") : bytes,
    profile: "gltf-motion-v1",
    resolveResource: (uri: string): Uint8Array<ArrayBufferLike> | null =>
      uri === "grounded.bin" ? payload : null,
  });
}

function motionGlb(source: string): Uint8Array {
  return encodeGlbFixture(source);
}

function rejects(
  mutate: (nodes: MotionNode[]) => void,
  message: string,
): boolean {
  const document: ReturnType<typeof motionDocument> = motionDocument();
  mutate(document.nodes as MotionNode[]);
  return throwsError(
    (): IAutoMovieExternalModelInspection => inspect(motionFixture(document)),
    message,
  );
}

function motionFixture(document: MotionDocument = motionDocument()): {
  document: {
    asset: { version: string };
    extensionsUsed: never[];
    buffers: { byteLength: number; uri: string }[];
    bufferViews: { buffer: number; byteOffset: number; byteLength: number }[];
    accessors: {
      bufferView: number;
      componentType: number;
      count: number;
      type: string;
    }[];
    nodes: (
      | {
          translation: number[];
          rotation: number[];
          name?: undefined;
          children?: undefined;
          scale?: undefined;
        }
      | {
          name: string;
          children: number[];
          translation?: undefined;
          rotation?: undefined;
          scale?: undefined;
        }
      | {
          name: string;
          children: number[];
          translation: number[];
          rotation: number[];
          scale: number[];
        }
    )[];
    scenes: { nodes: number[] }[];
    animations: {
      name: string;
      samplers: { input: number; output: number }[];
      channels: { sampler: number; target: { node: number; path: string } }[];
    }[];
  };
  bytes: Buffer<ArrayBuffer>;
  payload: Buffer<ArrayBuffer>;
} {
  const payload: Buffer<ArrayBuffer> = Buffer.alloc(40);
  payload.writeFloatLE(1, 4);
  payload.writeFloatLE(1, 20);
  payload.writeFloatLE(1, 36);
  document.buffers[0]!.byteLength = payload.byteLength;
  return {
    document,
    bytes: Buffer.from(JSON.stringify(document), "utf8"),
    payload,
  };
}

function motionDocument(): {
  asset: { version: string };
  extensionsUsed: never[];
  buffers: { byteLength: number; uri: string }[];
  bufferViews: { buffer: number; byteOffset: number; byteLength: number }[];
  accessors: {
    bufferView: number;
    componentType: number;
    count: number;
    type: string;
  }[];
  nodes: (
    | {
        translation: number[];
        rotation: number[];
        name?: undefined;
        children?: undefined;
        scale?: undefined;
      }
    | {
        name: string;
        children: number[];
        translation?: undefined;
        rotation?: undefined;
        scale?: undefined;
      }
    | {
        name: string;
        children: number[];
        translation: number[];
        rotation: number[];
        scale: number[];
      }
  )[];
  scenes: { nodes: number[] }[];
  animations: {
    name: string;
    samplers: { input: number; output: number }[];
    channels: { sampler: number; target: { node: number; path: string } }[];
  }[];
} {
  return {
    asset: { version: "2.0" },
    extensionsUsed: [],
    buffers: [{ byteLength: 40, uri: "grounded.bin" }],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: 8 },
      { buffer: 0, byteOffset: 8, byteLength: 32 },
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: 2, type: "SCALAR" },
      { bufferView: 1, componentType: 5126, count: 2, type: "VEC4" },
    ],
    nodes: [
      { translation: [0, 0.5, 0], rotation: [0, 0, 0, 0.99999] },
      { name: "", children: [0] },
      {
        name: "Root",
        children: [1],
        translation: [1, 2, 3],
        rotation: [0, 0, 0, 1],
        scale: [2, 3, 4],
      },
    ],
    scenes: [{ nodes: [2] }],
    animations: [
      {
        name: "Grounded",
        samplers: [{ input: 0, output: 1 }],
        channels: [{ sampler: 0, target: { node: 0, path: "rotation" } }],
      },
    ],
  };
}
