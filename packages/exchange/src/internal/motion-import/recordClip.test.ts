import type { IAutoMovieExternalMotionSource, IAutoMovieMotionImport } from "@automovie/interface";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, test } from "vitest";

import { AutoMovieIngestMotion } from "../../motion/AutoMovieIngestMotion";
import { createMotionFixture } from "../test/ingest/createMotionFixture";
import { encodeMotionFixture } from "../test/ingest/encodeMotionFixture";

const BYTES: Uint8Array = encodeMotionFixture(createMotionFixture());

function sha256(bytes: Uint8Array): string {
  return `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
}

function prepare(source: IAutoMovieMotionImport, file?: IAutoMovieExternalMotionSource): IAutoMovieMotionImport.IPrepared {
  return AutoMovieIngestMotion.prepare({ source, take: "clip_0", ...(file && { file }) });
}

/** A GLB baked from an FBX stack by an offline converter. */
function converted(): IAutoMovieExternalMotionSource {
  return {
    path: "motion/walk.glb",
    digest: sha256(BYTES),
    byteLength: BYTES.byteLength,
    conversion: {
      original: { path: "motion/walk.fbx", digest: sha256(new Uint8Array([1, 2, 3])), byteLength: 3 },
      converter: { name: "converter", version: "4.5.1" },
      stack: "Take 001",
      interval: { start: 0, end: 1 },
      metersPerUnit: 0.01,
      losses: ["camera animation"],
    },
  };
}

/** A take of one node in a text file, with its numbers in a sidecar. */
function text(space: string): IAutoMovieMotionImport {
  const bin: Uint8Array = new Uint8Array(new Float32Array([0, 1, 0, 0, 0, 1, 0, 0, 0, 1]).buffer);
  const source: object = {
    asset: { version: "2.0" },
    nodes: [{ name: "Boom" }],
    buffers: [{ byteLength: 40, uri: "turn.bin" }],
    bufferViews: [{ buffer: 0, byteLength: 8 }, { buffer: 0, byteOffset: 8, byteLength: 32 }],
    accessors: [
      { bufferView: 0, componentType: 5126, count: 2, type: "SCALAR", min: [0], max: [1] },
      { bufferView: 1, componentType: 5126, count: 2, type: "VEC4" },
    ],
    animations: [{ samplers: [{ input: 0, output: 1 }], channels: [{ sampler: 0, target: { node: 0, path: "rotation" } }] }],
    images: [{ uri: "paint.png" }],
  };
  return AutoMovieIngestMotion.readGltf(
    new TextEncoder().encode(JSON.stringify(source, null, space)),
    { resolveResource: (uri: string): Uint8Array | null => (uri === "turn.bin" ? bin : new Uint8Array([1])) },
  );
}

describe("the receipt of a prepared take", (): void => {
  test("identifies the bytes and the declared options", (): void => {
    assert.deepEqual(prepare(AutoMovieIngestMotion.readGltf(BYTES)).receipt.reading, {
      format: "gltf", digest: sha256(BYTES), byteLength: BYTES.byteLength, resources: [], options: null, findings: [],
    });
    const bytes: Uint8Array = new TextEncoder().encode(
      "HIERARCHY ROOT Boom { OFFSET 0 0 0 CHANNELS 1 Xrotation } MOTION Frames: 2 Frame Time: 0.1 1 2",
    );
    const basis = { x: 0, y: 0, z: 0, w: 1 };
    assert.deepEqual(prepare(AutoMovieIngestMotion.readBvh(bytes, { metersPerUnit: 0.01, basis, maxValues: 100 })).receipt.reading, {
      format: "bvh", digest: sha256(bytes), byteLength: bytes.byteLength, resources: [], options: { metersPerUnit: 0.01, basis }, findings: [],
    });
  });

  test("identifies each file that moves a source once, and asks for no picture", (): void => {
    const bin: Uint8Array = new Uint8Array(new Float32Array([0, 1, 0, 0, 0, 1, 0, 0, 0, 1]).buffer);
    assert.deepEqual(text("").reading.resources, [{ uri: "turn.bin", digest: sha256(bin) }]);
  });

  test("has a key that follows the content and not how it is written", (): void => {
    const [dense, wide] = [text(""), text("  ")];
    assert.notEqual(dense.reading.digest, wide.reading.digest);
    assert.equal(prepare(dense).receipt.key, prepare(wide).receipt.key);

    const source: IAutoMovieMotionImport = AutoMovieIngestMotion.readGltf(BYTES);
    const { key } = prepare(source).receipt;
    assert.equal(prepare(source, converted()).receipt.key, key);
    // One read value that differs is another motion, whoever changed it.
    const changes: readonly ((source: IAutoMovieMotionImport) => void)[] = [
      ({ takes }): void => { takes[0]!.tracks[0]!.values[0]! += 0.01; },
      ({ takes }): void => { takes[0]!.tracks[0]!.times[1]! += 0.01; },
      ({ takes }): void => { takes[0]!.tracks[0]!.interpolation = "step"; },
      ({ nodes }): void => { nodes[3]!.transform.translation.x += 0.01; },
      ({ nodes }): void => { nodes[3]!.parent = "node_0"; },
    ];
    const keys: readonly string[] = changes.map((change): string => {
      const changed: IAutoMovieMotionImport = structuredClone(source);
      change(changed);
      return prepare(changed).receipt.key;
    });
    assert.equal(new Set([key, ...keys]).size, changes.length + 1);
  });

  test("copies the record of a conversion", (): void => {
    const file: IAutoMovieExternalMotionSource = converted();
    const { receipt, findings } = prepare(AutoMovieIngestMotion.readGltf(BYTES), file);
    file.conversion!.losses.push("scale");
    assert.deepEqual([receipt.file, receipt.take, findings], [converted(), "clip_0", []]);
  });

  const broken: readonly (readonly [path: string, change: (conversion: IAutoMovieExternalMotionSource.IConversion) => void])[] = [
    ["original.path", (c): void => { c.original.path = " "; }],
    ["original.digest", (c): void => { c.original.digest = "sha256:AA"; }],
    ["original.byteLength", (c): void => { c.original.byteLength = 0; }],
    ["original.byteLength", (c): void => { c.original.byteLength = 2.5; }],
    ["converter.name", (c): void => { c.converter.name = ""; }],
    ["converter.version", (c): void => { c.converter.version = ""; }],
    ["stack", (c): void => { c.stack = ""; }],
    ["interval", (c): void => { c.interval.end = 0; }],
    ["metersPerUnit", (c): void => { c.metersPerUnit = 0; }],
  ];
  test("tells each part of a conversion that names nothing and keeps the take", (): void => {
    const source: IAutoMovieMotionImport = AutoMovieIngestMotion.readGltf(BYTES);
    const { clip } = prepare(source);
    for (const [path, change] of broken) {
      const file: IAutoMovieExternalMotionSource = converted();
      change(file.conversion!);
      const prepared: IAutoMovieMotionImport.IPrepared = prepare(source, file);
      assert.deepEqual(prepared.findings.map((finding) => finding.path), [`file.conversion.${path}`]);
      assert.deepEqual(prepared.clip, clip);
      assert.deepEqual(prepared.receipt.file, file);
    }
  });
});
