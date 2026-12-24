import type {
  IAutoMovieConstructionRealization,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanPreparedSkinMouthPart,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSkinInstance,
  IAutoMovieMesh,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, test } from "vitest";

import { AutoMovieHumanPreparedSkin as Skin } from "../../../skeleton/skin/AutoMovieHumanPreparedSkin";
import { createHumanSkinTubeFace } from "../../test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../../test/skin-rig/createHumanSkinTubeFrames";
import { createHumanSkinTubeMesh } from "../../test/skin-rig/createHumanSkinTubeMesh";
import { compactHumanSkin } from "../compactHumanSkin";
import { humanSpeechLining } from "../humanSpeechLining";
import { pickHumanMouthLining } from "../pickHumanMouthLining";
import type { IPreparedMeshBuffers } from "./IPreparedMeshBuffers";
import { PREPARED_MESH_BUFFERS } from "./PREPARED_MESH_BUFFERS";
import { attachPreparedMeshBuffers } from "./attachPreparedMeshBuffers";
import { decodeOctahedralNormals } from "./decodeOctahedralNormals";
import { encodeOctahedralNormalsInto } from "./encodeOctahedralNormalsInto";
import { readPreparedMeshBuffers } from "./readPreparedMeshBuffers";
import { skinOctahedralNormalDecode } from "./skinOctahedralNormalDecode";
import { skinOctahedralNormalEncode } from "./skinOctahedralNormalEncode";

describe("decodeHumanSkin zero-boxing and private prepared buffers", (): void => {
  const mesh: IAutoMovieConstructionRealization.IMesh =
    createHumanSkinTubeMesh();
  const frames: Map<string, IAutoMovieHumanSegmentFrame> =
    createHumanSkinTubeFrames();
  const face: ReturnType<typeof createHumanSkinTubeFace> =
    createHumanSkinTubeFace();
  const { tip, tipTop, molars, dorsum }: typeof face.mouth.tongue =
    face.mouth.tongue;
  const options: Skin.IPrepareOptions = {
    ...face,
    eyePieces: [
      {
        name: "eye.globe",
        positions: [
          0.092, 1.58, 0.032, 0.08, 1.592, 0.032, 0.068, 1.58, 0.032,
        ],
        indices: [0, 1, 2],
      },
    ],
    mouthPieces: [
      {
        name: "mouth.teeth.lower",
        positions: [0.09, 1.52, 0.01, 0.1, 1.52, 0, 0.09, 1.53, -0.01],
        indices: [0, 1, 2],
      },
      {
        name: "mouth.tongue",
        positions: [
          tip / 1000,
          tipTop / 1000,
          0,
          molars / 1000,
          dorsum / 1000,
          -0.002,
          molars / 1000,
          dorsum / 1000,
          0.002,
        ],
        indices: [0, 1, 2],
      },
    ],
  };
  const maximumBytes: number = 64 * 1024 * 1024;
  const identity: string = Skin.identity(mesh, frames, options);
  const prepared: IAutoMovieHumanPreparedSkin = Skin.prepare(
    mesh,
    frames,
    options,
  );
  const bytes: Uint8Array<ArrayBuffer> = Skin.encode(
    prepared,
    identity,
    maximumBytes,
  );

  test("decodes into non-enumerable typed buffers without eagerly boxing base attributes", (): void => {
    const unaligned: Uint8Array = new Uint8Array(bytes.length + 3);
    unaligned.set(bytes, 3);
    const decoded: IAutoMovieHumanPreparedSkin = Skin.decode(
      unaligned.subarray(3),
      identity,
      bytes.length,
    );
    unaligned.fill(0);

    const decodedMeshes: readonly IAutoMovieMesh[] = [
      decoded.bodyMesh,
      ...decoded.eyeMeshes.map((eye): IAutoMovieMesh => eye.mesh),
      ...decoded.mouthMeshes.map((part): IAutoMovieMesh => part.mesh),
    ];
    for (const decodedMesh of decodedMeshes) {
      assert.equal(
        Object.prototype.propertyIsEnumerable.call(
          decodedMesh,
          PREPARED_MESH_BUFFERS,
        ),
        false,
      );
      const buffers: IPreparedMeshBuffers | undefined =
        readPreparedMeshBuffers(decodedMesh);
      assert.ok(buffers !== undefined);
      assert.ok(buffers.positions instanceof Float32Array);
      assert.equal(
        typeof Object.getOwnPropertyDescriptor(decodedMesh, "positions")?.get,
        "function",
      );
      if (buffers.normals !== undefined) {
        assert.ok(buffers.normals instanceof Float32Array);
        assert.equal(
          typeof Object.getOwnPropertyDescriptor(decodedMesh, "normals")?.get,
          "function",
        );
      }
      if (buffers.indices !== undefined) {
        assert.ok(buffers.indices instanceof Uint16Array);
        assert.equal(
          typeof Object.getOwnPropertyDescriptor(decodedMesh, "indices")?.get,
          "function",
        );
      }
      for (const target of decodedMesh.targets ?? []) {
        assert.ok(target.positions instanceof Float32Array);
        if (target.normals !== null)
          assert.ok(target.normals instanceof Float32Array);
        if (target.indices !== undefined && target.indices !== null)
          assert.ok(target.indices instanceof Uint32Array);
      }
    }

    const bodyBuffers: IPreparedMeshBuffers = readPreparedMeshBuffers(
      decoded.bodyMesh,
    )!;
    assert.equal(bodyBuffers.positions!.length, prepared.bodyMesh.positions.length);
    assert.equal(bodyBuffers.indices!.length, prepared.bodyMesh.indices!.length);
    assert.ok(decoded.bodyMesh.skin!.boneIndices instanceof Uint16Array);
    assert.ok(decoded.bodyMesh.skin!.weights instanceof Float32Array);
  });

  test("preserves public JSON, Array.isArray and mutation invalidation on lazy materialization", (): void => {
    const decoded: IAutoMovieHumanPreparedSkin = Skin.decode(
      bytes,
      identity,
      maximumBytes,
    );
    assert.deepEqual(
      Object.keys(decoded.bodyMesh),
      Object.keys(prepared.bodyMesh),
    );
    const jsonRoundTrip: IAutoMovieMesh = JSON.parse(
      JSON.stringify(decoded.bodyMesh),
    ) as IAutoMovieMesh;
    assert.equal(Array.isArray(jsonRoundTrip.positions), true);
    assert.equal(Array.isArray(jsonRoundTrip.indices), true);
    assert.deepEqual(jsonRoundTrip.positions, prepared.bodyMesh.positions);
    assert.deepEqual(jsonRoundTrip.indices, prepared.bodyMesh.indices);

    const fresh: IAutoMovieHumanPreparedSkin = Skin.decode(
      bytes,
      identity,
      maximumBytes,
    );
    const buffers: IPreparedMeshBuffers = readPreparedMeshBuffers(
      fresh.bodyMesh,
    )!;
    assert.ok(buffers.positions instanceof Float32Array);
    const boxed: number[] | Float32Array = fresh.bodyMesh.positions;
    assert.equal(Array.isArray(boxed), true);
    assert.equal(buffers.positions, undefined);
    assert.equal(
      Object.getOwnPropertyDescriptor(fresh.bodyMesh, "positions")?.get,
      undefined,
    );
    assert.strictEqual(fresh.bodyMesh.positions, boxed);
    boxed[0] = 42;
    assert.equal(fresh.bodyMesh.positions[0], 42);

    const eyeMesh: IAutoMovieMesh = fresh.eyeMeshes[0]!.mesh;
    const eyeBuffers: IPreparedMeshBuffers = readPreparedMeshBuffers(eyeMesh)!;
    assert.ok(eyeBuffers.positions instanceof Float32Array);
    eyeMesh.positions = [1, 2, 3];
    assert.equal(eyeBuffers.positions, undefined);
    assert.deepEqual(eyeMesh.positions, [1, 2, 3]);
  });

  test("decodes sparse-u8-rgb and u8-norm colours directly into Float32Array without boxing", (): void => {
    const sparseColors: number[] = Array.from(
      { length: prepared.bodyMesh.positions.length },
      (_: unknown, i: number): number =>
        i < 3 ? Math.fround(Math.round(0.4 * 255) / 255) : 1,
    );
    const denseColors: number[] = Array.from(
      { length: prepared.bodyMesh.positions.length },
      (_: unknown, i: number): number =>
        Math.fround(((i * 17) % 256) / 255),
    );
    for (const colors of [sparseColors, denseColors]) {
      const tinted: IAutoMovieHumanPreparedSkin = {
        ...prepared,
        bodyMesh: { ...prepared.bodyMesh, colors },
      };
      const encoded: Uint8Array<ArrayBuffer> = Skin.encode(
        tinted,
        identity,
        maximumBytes,
      );
      const decoded: IAutoMovieHumanPreparedSkin = Skin.decode(
        encoded,
        identity,
        encoded.length,
      );
      const buffers: IPreparedMeshBuffers = readPreparedMeshBuffers(
        decoded.bodyMesh,
      )!;
      assert.ok(buffers.colors instanceof Float32Array);
      assert.equal(
        typeof Object.getOwnPropertyDescriptor(decoded.bodyMesh, "colors")?.get,
        "function",
      );
      assert.equal(buffers.colors.length, colors.length);
      for (let i: number = 0; i < colors.length; ++i)
        assert.equal(Object.is(buffers.colors[i], colors[i]), true);
      assert.deepEqual(Skin.encode(decoded, identity, encoded.length), encoded);
      // Re-encoding a decoded skin must never box or detach its typed buffers.
      assert.ok(buffers.positions instanceof Float32Array);
      assert.ok(buffers.normals instanceof Float32Array);
      assert.ok(buffers.colors instanceof Float32Array);
      assert.ok(buffers.indices instanceof Uint16Array);
      assert.equal(
        typeof Object.getOwnPropertyDescriptor(decoded.bodyMesh, "positions")?.get,
        "function",
      );
      assert.equal(
        typeof Object.getOwnPropertyDescriptor(decoded.bodyMesh, "normals")?.get,
        "function",
      );
      assert.equal(
        typeof Object.getOwnPropertyDescriptor(decoded.bodyMesh, "colors")?.get,
        "function",
      );
      assert.equal(
        typeof Object.getOwnPropertyDescriptor(decoded.bodyMesh, "indices")?.get,
        "function",
      );
    }
  });

  test("attaches private typed buffers on cold preparation and rejects oversized sparse colour counts", (): void => {
    const cold: IAutoMovieHumanPreparedSkin = Skin.prepare(
      mesh,
      frames,
      options,
    );
    const coldBuffers: IPreparedMeshBuffers | undefined =
      readPreparedMeshBuffers(cold.bodyMesh);
    assert.ok(coldBuffers !== undefined);
    assert.ok(coldBuffers.positions instanceof Float32Array);
    assert.ok(coldBuffers.normals instanceof Float32Array);
    assert.ok(coldBuffers.indices instanceof Uint16Array);
    assert.equal(
      typeof Object.getOwnPropertyDescriptor(cold.bodyMesh, "positions")?.get,
      "function",
    );
    assert.equal(
      typeof Object.getOwnPropertyDescriptor(cold.bodyMesh, "indices")?.get,
      "function",
    );
    const coldEncoded: Uint8Array<ArrayBuffer> = Skin.encode(
      cold,
      identity,
      maximumBytes,
    );
    assert.deepEqual(coldEncoded, bytes);
    assert.equal(
      typeof Object.getOwnPropertyDescriptor(cold.bodyMesh, "positions")?.get,
      "function",
    );

    // A signed archive whose sparse-u8-rgb count exceeds the payload budget
    // must be refused before allocating the expanded Float32Array.
    const sparseColors: number[] = Array.from(
      { length: prepared.bodyMesh.positions.length },
      (_: unknown, i: number): number =>
        i < 3 ? Math.fround(Math.round(0.4 * 255) / 255) : 1,
    );
    const tinted: IAutoMovieHumanPreparedSkin = {
      ...prepared,
      bodyMesh: { ...prepared.bodyMesh, colors: sparseColors },
    };
    const encoded: Uint8Array<ArrayBuffer> = Skin.encode(
      tinted,
      identity,
      maximumBytes,
    );
    const raw: Buffer = Buffer.from(encoded);
    const headerLength: number = Number(raw.readBigUInt64LE(0));
    const start: number = 8 + headerLength;
    const header: Record<string, unknown> = JSON.parse(
      raw.toString("utf8", 8, start),
    ) as Record<string, unknown>;
    const meta: Record<string, string> = header.__metadata__ as Record<
      string,
      string
    >;
    const originalCount: string = `"encoding":"sparse-u8-rgb","count":${sparseColors.length}`;
    assert.ok(meta.skin!.includes(originalCount));
    meta.skin = meta.skin!.replace(
      originalCount,
      `"encoding":"sparse-u8-rgb","count":${Math.floor(maximumBytes / 4) * 3}`,
    );
    const nextHeaderBytes: Buffer = Buffer.from(JSON.stringify(header), "utf8");
    const paddedHeaderLength: number = 8 * Math.ceil(nextHeaderBytes.length / 8);
    const payload: Buffer = raw.subarray(start, raw.length - 32);
    const forged: Buffer = Buffer.alloc(8 + paddedHeaderLength + payload.length + 32);
    forged.writeBigUInt64LE(BigInt(paddedHeaderLength), 0);
    nextHeaderBytes.copy(forged, 8);
    forged.fill(0x20, 8 + nextHeaderBytes.length, 8 + paddedHeaderLength);
    payload.copy(forged, 8 + paddedHeaderLength);
    createHash("sha256")
      .update(forged.subarray(0, forged.length - 32))
      .digest()
      .copy(forged, forged.length - 32);
    assert.throws(
      (): IAutoMovieHumanPreparedSkin => Skin.decode(forged, identity, maximumBytes),
      /bounds/u,
    );
  });

  test("decodeOctahedralNormals matches skinOctahedralNormalDecode bit for bit", (): void => {
    const samples: readonly [number, number, number][] = [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1],
      [1 / Math.sqrt(3), 1 / Math.sqrt(3), 1 / Math.sqrt(3)],
      [-0.6, 0.4, -Math.sqrt(1 - 0.36 - 0.16)],
      [0.25, -0.75, -Math.sqrt(1 - 0.0625 - 0.5625)],
    ];
    const extraPairs: readonly [number, number][] = [
      [-32767, 0],
      [0, -32767],
      [-2, 32767],
      [2, 32767],
      [-20000, -32767],
      [20000, -32767],
      [32767, -2],
      [32767, 2],
      [-32767, -12345],
      [-32767, 12345],
      [-32767, -32767],
      [32767, 32767],
      [-32768, 32767],
    ];
    const encodedPairs: Int16Array = new Int16Array(
      (samples.length + extraPairs.length) * 2,
    );
    for (let i: number = 0; i < samples.length; ++i) {
      const [x, y, z]: [number, number, number] = samples[i]!;
      const [qx, qy]: [number, number] = skinOctahedralNormalEncode(x, y, z);
      encodedPairs[2 * i] = qx;
      encodedPairs[2 * i + 1] = qy;
    }
    for (let i: number = 0; i < extraPairs.length; ++i) {
      const [qx, qy]: [number, number] = extraPairs[i]!;
      encodedPairs[2 * (samples.length + i)] = qx;
      encodedPairs[2 * (samples.length + i) + 1] = qy;
    }

    const decoded: Float32Array = decodeOctahedralNormals(encodedPairs);
    assert.equal(decoded.length, (encodedPairs.length / 2) * 3);
    for (let v: number = 0; v < encodedPairs.length / 2; ++v) {
      const expected: [number, number, number] = skinOctahedralNormalDecode(
        encodedPairs[2 * v]!,
        encodedPairs[2 * v + 1]!,
      );
      assert.equal(Object.is(decoded[3 * v], expected[0]), true);
      assert.equal(Object.is(decoded[3 * v + 1], expected[1]), true);
      assert.equal(Object.is(decoded[3 * v + 2], expected[2]), true);
    }
    // Equivalent folded seam pairs decode identically in decodeOctahedralNormals.
    for (let pairOffset: number = 2; pairOffset <= 10; pairOffset += 2) {
      const a: number = samples.length + pairOffset;
      const b: number = a + 1;
      for (let k: number = 0; k < 3; ++k)
        assert.equal(Object.is(decoded[3 * a + k], decoded[3 * b + k]), true);
    }
  });

  test("attachPreparedMeshBuffers preserves Uint32Array indices and omitted optional keys", (): void => {
    const meshObject: IAutoMovieMesh = {
      positions: [],
      normals: null,
      uvs: null,
      indices: null,
      skin: null,
    };
    const positions: Float32Array = new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]);
    const indices: Uint32Array = new Uint32Array([0, 1, 2]);
    attachPreparedMeshBuffers(meshObject, { positions, indices });
    assert.equal("colors" in meshObject, false);
    assert.equal("reliefWeights" in meshObject, false);
    assert.equal(meshObject.normals, null);
    assert.equal(meshObject.uvs, null);
    const attached: IPreparedMeshBuffers = readPreparedMeshBuffers(meshObject)!;
    assert.strictEqual(attached.positions, positions);
    assert.strictEqual(attached.indices, indices);
    assert.deepEqual(meshObject.indices, [0, 1, 2]);
    assert.equal(attached.indices, undefined);
  });

  test("narrows fitting Uint32Array indices to Uint16Array on compaction and matches encodeOctahedralNormalsInto bit for bit", (): void => {
    const narrowMesh: IAutoMovieMesh = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
      normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
      uvs: null,
      indices: null,
      skin: null,
    };
    attachPreparedMeshBuffers(narrowMesh, {
      positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
      normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
      indices: new Uint32Array([0, 1, 2]),
    });
    compactHumanSkin({
      ...prepared,
      bodyMesh: narrowMesh,
      eyeMeshes: [],
      mouthMeshes: [],
    });
    const compacted: IPreparedMeshBuffers = readPreparedMeshBuffers(narrowMesh)!;
    assert.ok(compacted.indices instanceof Uint16Array);
    assert.deepEqual(Array.from(compacted.indices), [0, 1, 2]);

    const wideMesh: IAutoMovieMesh = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
      normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
      uvs: null,
      indices: null,
      skin: null,
    };
    attachPreparedMeshBuffers(wideMesh, {
      positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
      normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
      indices: new Uint32Array([0, 1, 70000]),
    });
    compactHumanSkin({
      ...prepared,
      bodyMesh: wideMesh,
      eyeMeshes: [],
      mouthMeshes: [],
    });
    const wideBuffers: IPreparedMeshBuffers = readPreparedMeshBuffers(wideMesh)!;
    assert.ok(wideBuffers.indices instanceof Uint32Array);
    assert.deepEqual(Array.from(wideBuffers.indices), [0, 1, 70000]);

    const unitSamples: Float32Array = new Float32Array([
      0, 0, 0,
      1, 0, 0,
      -1, 0, 0,
      0, 1, 0,
      0, -1, 0,
      0, 0, 1,
      0, 0, -1,
      1 / Math.sqrt(3), 1 / Math.sqrt(3), 1 / Math.sqrt(3),
      -0.6, 0.4, -Math.sqrt(1 - 0.36 - 0.16),
      0.25, -0.75, -Math.sqrt(1 - 0.0625 - 0.5625),
    ]);
    const outBuffer: ArrayBuffer = new ArrayBuffer((unitSamples.length / 3) * 4 + 8);
    const outView: DataView = new DataView(outBuffer);
    const endOffset: number = encodeOctahedralNormalsInto(unitSamples, outView, 4);
    assert.equal(endOffset, 4 + (unitSamples.length / 3) * 4);
    for (let v: number = 0; v < unitSamples.length / 3; ++v) {
      const [qx, qy]: [number, number] = skinOctahedralNormalEncode(
        unitSamples[3 * v]!,
        unitSamples[3 * v + 1]!,
        unitSamples[3 * v + 2]!,
      );
      assert.equal(outView.getInt16(4 + 4 * v, true), qx);
      assert.equal(outView.getInt16(4 + 4 * v + 2, true), qy);
    }
  });

  test("keeps private typed buffers unboxed across CPU body, mouth, lining and tongue evaluation", (): void => {
    const cold: IAutoMovieHumanPreparedSkin = Skin.prepare(
      mesh,
      frames,
      options,
    );
    const decoded: IAutoMovieHumanPreparedSkin = Skin.decode(
      bytes,
      identity,
      bytes.length,
    );
    const evaluate = (
      skin: IAutoMovieHumanPreparedSkin,
    ): {
      body: Float64Array;
      lower: Float64Array;
      tongue: Float64Array;
    } => {
      pickHumanMouthLining(skin);
      humanSpeechLining(skin);
      const instance: IAutoMovieHumanSkinInstance = skin.instantiate();
      try {
        assert.ok(
          instance.patch({
            joints: [{ bone: "leftLowerArm", flexion: 60, abduction: 0, twist: 0 }],
            expressionWeights: { jawOpen: 0.5, tongueOut: 1 },
          }).success,
        );
        const body: Float64Array = instance.positions().slice();
        instance.partPositions("eye.globe");
        const lower: Float64Array = instance
          .partPositions("mouth.teeth.lower")
          .slice();
        const tongue: Float64Array = instance
          .partPositions("mouth.tongue")
          .slice();
        return { body, lower, tongue };
      } finally {
        instance.dispose();
      }
    };
    const coldOut: ReturnType<typeof evaluate> = evaluate(cold);
    const decodedOut: ReturnType<typeof evaluate> = evaluate(decoded);
    assert.deepEqual(decodedOut.body, coldOut.body);
    assert.deepEqual(decodedOut.lower, coldOut.lower);
    assert.deepEqual(decodedOut.tongue, coldOut.tongue);
    for (const skin of [cold, decoded]) {
      const checked: readonly IAutoMovieMesh[] = [
        skin.bodyMesh,
        ...skin.eyeMeshes.map((eye): IAutoMovieMesh => eye.mesh),
        ...skin.mouthMeshes.map(
          (part: IAutoMovieHumanPreparedSkinMouthPart): IAutoMovieMesh => part.mesh,
        ),
      ];
      for (const targetMesh of checked) {
        const buffers: IPreparedMeshBuffers | undefined =
          readPreparedMeshBuffers(targetMesh);
        assert.ok(buffers !== undefined);
        assert.ok(buffers.positions instanceof Float32Array);
        assert.ok(buffers.normals instanceof Float32Array);
        assert.ok(buffers.indices instanceof Uint16Array);
        assert.equal(
          typeof Object.getOwnPropertyDescriptor(targetMesh, "positions")?.get,
          "function",
        );
        assert.equal(
          typeof Object.getOwnPropertyDescriptor(targetMesh, "normals")?.get,
          "function",
        );
        assert.equal(
          typeof Object.getOwnPropertyDescriptor(targetMesh, "indices")?.get,
          "function",
        );
        if (buffers.colors !== undefined) {
          assert.ok(buffers.colors instanceof Float32Array);
          assert.equal(
            typeof Object.getOwnPropertyDescriptor(targetMesh, "colors")?.get,
            "function",
          );
        }
      }
    }
  });
});
