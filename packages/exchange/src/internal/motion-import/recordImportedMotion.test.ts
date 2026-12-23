import {
  AutoMovieGeometryHumanoidJointAxes,
} from "@automovie/geometry";
import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieExternalMotionSource,
  IAutoMovieHumanoidRetargetResult,
  IAutoMovieMotionImport,
  IAutoMovieSkeleton,
} from "@automovie/interface";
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

function prepare(
  source: IAutoMovieMotionImport,
  change: Partial<IAutoMovieMotionImport.ISelection> = {},
): IAutoMovieMotionImport.IPrepared {
  return AutoMovieIngestMotion.prepare({
    source, take: "clip_0", mapping: source.mapping, skeleton: "source", motionId: "walk", ...change,
  });
}

/** A GLB baked from an FBX stack by an offline converter. */
function converted(): IAutoMovieExternalMotionSource {
  return {
    path: "motion/walk.glb",
    digest: sha256(BYTES),
    byteLength: BYTES.byteLength,
    conversion: {
      original: { path: "motion/walk.fbx", digest: sha256(new Uint8Array([1, 2, 3])), byteLength: 3 },
      converter: { name: "blender", version: "4.5.1" },
      stack: "Take 001",
      interval: { start: 0, end: 1 },
      metersPerUnit: 0.01,
      losses: ["camera animation"],
    },
  };
}

describe("imported motion receipts", (): void => {
  test("identify the bytes and the declared options", (): void => {
    assert.deepEqual(AutoMovieIngestMotion.readGltf(BYTES).reading, {
      format: "gltf", digest: sha256(BYTES), byteLength: BYTES.byteLength, resources: [], options: null, findings: [],
    });
    const text: Uint8Array = new TextEncoder().encode(
      "HIERARCHY ROOT Hips { OFFSET 0 0 0 CHANNELS 1 Xrotation } MOTION Frames: 2 Frame Time: 0.1 1 2",
    );
    const basis = { x: 0, y: 0, z: 0, w: 1 };
    const { reading }: IAutoMovieMotionImport = AutoMovieIngestMotion.readBvh(text, { metersPerUnit: 0.01, basis, maxValues: 100 });
    assert.deepEqual(reading, {
      format: "bvh", digest: sha256(text), byteLength: text.byteLength, resources: [], options: { metersPerUnit: 0.01, basis }, findings: [],
    });
  });

  test("identify each file a source refers to once", (): void => {
    const bin: Uint8Array = new Uint8Array(new Float32Array([0, 1, 0, 0, 0, 1, 0, 0, 0, 1]).buffer);
    const source: object = {
      asset: { version: "2.0" },
      nodes: [{ name: "Hips" }],
      buffers: [{ byteLength: 40, uri: "walk.bin" }],
      bufferViews: [{ buffer: 0, byteLength: 8 }, { buffer: 0, byteOffset: 8, byteLength: 32 }],
      accessors: [
        { bufferView: 0, componentType: 5126, count: 2, type: "SCALAR", min: [0], max: [1] },
        { bufferView: 1, componentType: 5126, count: 2, type: "VEC4" },
      ],
      animations: [{ samplers: [{ input: 0, output: 1 }], channels: [{ sampler: 0, target: { node: 0, path: "rotation" } }] }],
    };
    const { reading }: IAutoMovieMotionImport = AutoMovieIngestMotion.readGltf(
      new TextEncoder().encode(JSON.stringify(source)),
      { resolveResource: (uri: string): Uint8Array | null => (uri === "walk.bin" ? bin : null) },
    );
    assert.deepEqual(reading.resources, [{ uri: "walk.bin", digest: sha256(bin) }]);
  });

  test("share a key only between selections that convert alike", (): void => {
    const source: IAutoMovieMotionImport = AutoMovieIngestMotion.readGltf(BYTES);
    const { key }: IAutoMovieMotionImport.IReceipt = prepare(source).receipt;
    assert.equal(prepare(AutoMovieIngestMotion.readGltf(new Uint8Array(BYTES))).receipt.key, key);
    // Where the file came from decides nothing about its motion.
    assert.equal(prepare(source, { file: converted() }).receipt.key, key);
    assert.equal(prepare({ ...source, reading: { ...source.reading, digest: sha256(new Uint8Array([9])) } }).receipt.key, key);
    // One read value that differs is another motion, whoever changed it.
    const moved: IAutoMovieMotionImport = structuredClone(source);
    const path = moved.takes[0]!.tracks.find(
      ({ channel }): boolean => channel.kind === "node" && channel.path === "translation",
    )!;
    path.values = path.values.map((value: number, index: number): number => (index === 0 ? value + 0.01 : value));
    const keys: string[] = [
      prepare(moved),
      prepare(source, { mapping: source.mapping.filter(({ bone }): boolean => bone !== "head") }),
      prepare(source, { skeleton: "other" }),
      prepare(source, { motionId: "other" }),
      prepare(source, { sampleRate: 60 }),
      prepare(source, { tolerance: { rotation: 0.1, translation: 0.001 } }),
    ].map(({ receipt }: IAutoMovieMotionImport.IPrepared): string => receipt.key);
    assert.equal(new Set([key, ...keys]).size, keys.length + 1);
  });

  test("record a converted file and copy what they hold", (): void => {
    const file: IAutoMovieExternalMotionSource = converted();
    const source: IAutoMovieMotionImport = AutoMovieIngestMotion.readGltf(BYTES);
    const { receipt }: IAutoMovieMotionImport.IPrepared = prepare(source, { file });
    assert.deepEqual(receipt.file, converted());
    assert.equal(receipt.take, "clip_0");
    file.conversion!.losses.push("scale");
    source.mapping[0]!.node = "node_9";
    assert.deepEqual(receipt.file, converted());
    assert.notEqual(receipt.mapping[0]!.node, "node_9");
  });

  test("refuse bytes other than the pinned ones", (): void => {
    const altered: Uint8Array = new Uint8Array(BYTES);
    // The last byte belongs to the hips path's final metre value.
    altered[altered.length - 1]! ^= 1;
    assert.throws(
      (): unknown => prepare(AutoMovieIngestMotion.readGltf(altered), { file: converted() }),
      /file "motion\/walk.glb" is pinned as sha256:[0-9a-f]{64} with \d+ bytes, but sha256/u,
    );
  });

  const broken: readonly [(conversion: IAutoMovieExternalMotionSource.IConversion) => void, RegExp][] = [
    [(c): void => { c.original.path = " "; }, /original path must be non-blank/u],
    [(c): void => { c.original.digest = "sha256:AA"; }, /original digest "sha256:AA"/u],
    [(c): void => { c.original.byteLength = 0; }, /original byteLength 0/u],
    [(c): void => { c.converter.name = ""; }, /converter name must be non-blank/u],
    [(c): void => { c.converter.version = ""; }, /converter version must be non-blank/u],
    [(c): void => { c.stack = ""; }, /stack must be non-blank/u],
    [(c): void => { c.interval.end = 0; }, /interval 0 to 0 must be finite and increasing/u],
    [(c): void => { c.metersPerUnit = 0; }, /metersPerUnit must be finite and positive/u],
  ];
  for (const [change, reason] of broken)
    test(`refuse a conversion record when its ${reason.source}`, (): void => {
      const file: IAutoMovieExternalMotionSource = converted();
      change(file.conversion!);
      assert.throws((): unknown => prepare(AutoMovieIngestMotion.readGltf(BYTES), { file }), reason);
    });

  test("serve two unequal figures from one read and one conversion", (): void => {
    const bytes: Uint8Array<ArrayBuffer> = new Uint8Array(BYTES);
    const source: IAutoMovieMotionImport = AutoMovieIngestMotion.readGltf(bytes);
    const prepared: IAutoMovieMotionImport.IPrepared = prepare(source);
    // Nothing is left to decode or convert again.
    structuredClone(bytes.buffer, { transfer: [bytes.buffer] });
    source.takes.length = 0;
    source.nodes.length = 0;
    const heights: number[] = [0.8, 1.3].map((legs: number): number => {
      const target: IAutoMovieSkeleton = structuredClone(prepared.source);
      target.id = `legs-${legs}`;
      for (const { bone, rest } of target.bones) {
        if (bone === "hips") rest.translation.y = 0.05 + 0.95 * legs;
        if (bone.endsWith("LowerLeg") || bone.endsWith("Foot")) rest.translation.y *= legs;
      }
      const compiler: AutoMovieCompiler = new AutoMovieCompiler();
      let result: IAutoMovieHumanoidRetargetResult;
      try {
        result = compiler.motion.author.retarget({ source: prepared.source, motion: prepared.motion, target });
        assert.ok(result.success, JSON.stringify(result));
        const rig = compiler.motion.query.prepareRig({
          skeleton: target, jointAxes: AutoMovieGeometryHumanoidJointAxes, restFrames: AutoMovieHumanoidRestFrame,
        });
        assert.ok(rig.success);
        const clip = compiler.motion.query.preparePlayback(result.value.motion);
        assert.ok(clip.success);
        const start = clip.value.read(0);
        assert.ok(start.success);
        const sample = rig.value.read(start.value);
        assert.ok(sample.success);
        const foot = sample.value.bones.find(({ bone }): boolean => bone === "rightFoot")!;
        return foot.worldPosition.y;
      } finally {
        compiler.close();
      }
    });
    // The right leg is straight at the first second, so the foot stands at the rest of its
    // figure: 0.05 m on the source and 0.05 m times `legs` on the target. A contact of the
    // source may hold it at 0.05 m, so it is at most 0.3 * 0.05 m away. The rest is rounding
    // of the file's 32-bit metres, whose step at 1 m is 2^-23.
    for (const height of heights)
      assert.ok(Math.abs(height - 0.05) <= 0.3 * 0.05 + 4 * 2 ** -23, `${height}`);
  });
});
