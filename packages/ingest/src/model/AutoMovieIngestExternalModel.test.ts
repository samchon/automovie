import type {
  IAutoMovieBone,
  IAutoMovieExternalModelInspection,
  IAutoMovieExternalMotionAdoptionDecision,
  IAutoMovieExternalMotionAdoptionReceipt,
  IAutoMovieTrack,
} from "@automovie/interface";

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

  test("admits static GLB bytes and reports invalid framing, profiles and extensions", (): void => {
    const bytes: Buffer = encodeGlbFixture(JSON.stringify(document()));
    const accepted: ReturnType<typeof AutoMovieIngestExternalModel.inspectBytes> =
      AutoMovieIngestExternalModel.inspectBytes({
        path: "public/models/actor.glb",
        bytes,
        profile: "gltf-static-v1",
      });
    assert.ok(
      accepted.format === "glb" &&
        accepted.counts.meshes === 1 &&
        accepted.counts.nodes === 1,
      "container control reaches static mesh admission",
    );
    const badMagic: Buffer = Buffer.from(bytes);
    badMagic.writeUInt32LE(0x12345678, 0);
    assert.throws(
      () =>
        AutoMovieIngestExternalModel.inspectBytes({
          path: "public/models/actor.glb",
          bytes: badMagic,
          profile: "gltf-static-v1",
        }),
      /invalid magic value/,
    );
    assert.throws(
      (): IAutoMovieExternalModelInspection =>
        AutoMovieIngestExternalModel.inspectBytes({
          path: "public/models/actor.glb",
          bytes,
          profile: "sculpt-v9",
        }),
      /Unsupported external-model ingest profile/,
    );
    assert.throws(
      (): IAutoMovieExternalModelInspection =>
        AutoMovieIngestExternalModel.inspectBytes({
          path: "public/models/actor.fbx",
          bytes,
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

describe("AutoMovieIngestExternalModel.adoptMotion", (): void => {
  for (const mode of ["native", "retarget"] as const)
    test("returns a detached, canonical " + mode + " receipt", (): void => {
      const { inspection, source, binding, chest }: IMotionAdoption =
        motionAdoption();
      const decision: IAutoMovieExternalMotionAdoptionDecision =
        mode === "native"
          ? { ...binding, mode }
          : {
              ...binding,
              mode,
              target: "actor/main",
              translationScale: 1.25,
            };
      const adopt = (): IAutoMovieExternalMotionAdoptionReceipt =>
        AutoMovieIngestExternalModel.adoptMotion({ inspection, source, decision });
      const receipt: IAutoMovieExternalMotionAdoptionReceipt = adopt();
      const copied: IAutoMovieBone | undefined =
        receipt.handoff.sourceRig.bones[1];
      const track: IAutoMovieTrack | undefined = receipt.take.tracks[0];
      assert.ok(copied?.axes && copied.constraint?.swingTwist && track);
      assert.ok(chest.axes && chest.constraint?.swingTwist);
      assert.equal(receipt.mode, mode);
      assert.deepEqual(receipt.source, source);
      assert.deepEqual(receipt.handoff.mapping, [
        { node: "node_0", bone: "hips" },
        { node: "node_1", bone: "chest" },
      ]);
      assert.deepEqual(
        decision.mapping.map((entry) => entry.node),
        ["node_1", "node_0"],
      );
      assert.equal(receipt.handoff.mode, mode);
      if (receipt.handoff.mode === "retarget")
        assert.deepEqual(
          [receipt.handoff.target, receipt.handoff.translationScale],
          ["actor/main", 1.25],
        );

      copied.axes.flexion.x = 9;
      copied.constraint.swingTwist.twist.max = 80;
      track.times[0] = 99;
      chest.axes.abduction.z = 3;
      chest.axes.twist.y = 4;
      chest.axes.twistPlacement = "distal";
      chest.constraint.swingTwist.twist.min = -50;
      assert.deepEqual(
        [
          chest.axes.flexion.x,
          chest.constraint.swingTwist.twist.max,
          copied.axes.abduction.z,
          copied.axes.twist.y,
          copied.axes.twistPlacement,
          copied.constraint.swingTwist.twist.min,
          adopt().take.tracks[0]?.times[0],
        ],
        [1, 20, 1, 1, "proximal", -20, 0],
      );
      delete chest.axes;
      chest.constraint.swingTwist = null;
      const next: IAutoMovieBone | undefined = adopt().handoff.sourceRig.bones[1];
      assert.ok(next?.constraint);
      assert.equal(next.axes, undefined);
      assert.equal(next.constraint.swingTwist, null);
    });

  test("requires the inspected byte length and a mapping for every animated node", (): void => {
    const { inspection, source, binding }: IMotionAdoption = motionAdoption();
    const decision: IAutoMovieExternalMotionAdoptionDecision = {
      ...binding,
      mode: "native",
    };
    assert.throws(
      () =>
        AutoMovieIngestExternalModel.adoptMotion({
          inspection,
          source: { ...source, byteLength: source.byteLength + 1 },
          decision,
        }),
      /does not match inspected byteLength/,
    );
    assert.throws(
      () =>
        AutoMovieIngestExternalModel.adoptMotion({
          inspection,
          source,
          decision: { ...decision, mapping: [{ node: "node_0", bone: "hips" }] },
        }),
      /track node "node_1" has no explicit semantic mapping/,
    );
    assert.throws(
      () =>
        AutoMovieIngestExternalModel.adoptMotion({
          inspection,
          source,
          decision: { ...decision, mapping: [] },
        }),
      /semantic mapping must not be empty/,
    );
  });
});

interface IMotionAdoption {
  inspection: IAutoMovieExternalModelInspection;
  source: IAutoMovieExternalMotionAdoptionReceipt.IProps["source"];
  binding: Pick<
    IAutoMovieExternalMotionAdoptionDecision,
    "take" | "sourceRig" | "mapping"
  >;
  chest: IAutoMovieBone;
}

function motionAdoption(): IMotionAdoption {
  const document: MotionDocument = motionDocument();
  document.nodes = [
    { name: "Hips", children: [1] },
    { translation: [0, 1, 0], rotation: [0, 0, 0, 1] },
  ];
  document.scenes = [{ nodes: [0] }];
  document.animations[0]!.channels.push({
    sampler: 0,
    target: { node: 1, path: "rotation" },
  });
  const fixture: ReturnType<typeof motionFixture> = motionFixture(document);
  const chest: IAutoMovieBone = {
    bone: "chest",
    parent: "hips",
    rest: {
      translation: { x: 0, y: 1, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    axes: {
      flexion: { x: 1, y: 0, z: 0 },
      abduction: { x: 0, y: 0, z: 1 },
      twist: { x: 0, y: 1, z: 0 },
      twistPlacement: "proximal",
    },
    constraint: {
      flexion: { min: -10, max: 45 },
      abduction: null,
      twist: { min: -20, max: 20 },
      swingDeg: 60,
      swingTwist: { twist: { min: -20, max: 20 }, reach: 90 },
    },
  };
  return {
    inspection: inspect(fixture),
    source: {
      path: "public/motion/grounded.gltf",
      digest:
        "sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      byteLength: fixture.bytes.byteLength,
    },
    binding: {
      take: "clip_0",
      sourceRig: {
        id: "source-rig",
        bones: [
          {
            bone: "hips",
            parent: null,
            rest: {
              translation: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
              scale: { x: 1, y: 1, z: 1 },
            },
            constraint: null,
          },
          chest,
        ],
      },
      mapping: [
        { node: "node_1", bone: "chest" },
        { node: "node_0", bone: "hips" },
      ],
    },
    chest,
  };
}
