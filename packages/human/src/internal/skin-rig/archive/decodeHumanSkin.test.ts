import type {
  IAutoMovieConstructionRealization,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanPreparedSkinMouthPart,
  IAutoMovieHumanSkinInstance,
  IAutoMovieMesh,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieHumanPreparedSkin as Skin } from "../../../skeleton/skin/AutoMovieHumanPreparedSkin";
import type { IAutoMovieHumanSegmentFrame } from "../../../typings/IAutoMovieHumanSegmentFrame";
import { createHumanSkinTubeFace } from "../../test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../../test/skin-rig/createHumanSkinTubeFrames";
import { createHumanSkinTubeMesh } from "../../test/skin-rig/createHumanSkinTubeMesh";
import { stateHumanValues } from "../../test/skin-rig/stateHumanValues";
import { compactHumanSkin } from "../compactHumanSkin";
import { pickHumanMouthLining } from "../pickHumanMouthLining";

describe("decodeHumanSkin", (): void => {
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

  test("decodes every stream into a typed array that the skin owns", (): void => {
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
      assert.ok(decodedMesh.positions instanceof Float32Array);
      if (decodedMesh.normals !== null)
        assert.ok(decodedMesh.normals instanceof Float32Array);
      if (decodedMesh.indices !== null)
        assert.ok(decodedMesh.indices instanceof Uint16Array);
      for (const target of decodedMesh.targets ?? []) {
        assert.ok(target.positions instanceof Float32Array);
        if (target.normals !== null)
          assert.ok(target.normals instanceof Float32Array);
        if (target.indices !== undefined && target.indices !== null)
          assert.ok(target.indices instanceof Uint32Array);
      }
    }

    assert.deepEqual(decoded.bodyMesh.positions, prepared.bodyMesh.positions);
    assert.deepEqual(decoded.bodyMesh.indices, prepared.bodyMesh.indices);
    assert.deepEqual(Object.keys(decoded.bodyMesh), Object.keys(prepared.bodyMesh));
    assert.ok(decoded.bodyMesh.skin!.boneIndices instanceof Uint16Array);
    assert.ok(decoded.bodyMesh.skin!.weights instanceof Float32Array);
  });

  test("refuses a stored point without weight by its part", (): void => {
    const { skin } = prepared.bodyMesh;
    const weights: Float32Array = Float32Array.from(skin!.weights);
    const stride: number = weights.length / (prepared.bodyMesh.positions.length / 3);
    weights.fill(0, 5 * stride, 6 * stride);
    const torn: Uint8Array<ArrayBuffer> = Skin.encode(
      { ...prepared, bodyMesh: { ...prepared.bodyMesh, skin: { ...skin!, weights } } },
      identity,
      maximumBytes,
    );
    assert.throws(
      (): unknown => Skin.decode(torn, identity, maximumBytes),
      (error: Error): boolean =>
        error.message.includes(`point 5 of ${prepared.coordinate(5).owner} at`),
    );
  });

  test("gives back few and many colours as they were", (): void => {
    const { length } = prepared.bodyMesh.positions;
    const sparseColors: Float32Array = Float32Array.from({ length }, (_, i): number =>
      i < 3 ? 102 / 255 : 1,
    );
    const denseColors: Float32Array = Float32Array.from({ length }, (_, i): number =>
      ((i * 17) % 256) / 255,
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
      const drawn: IAutoMovieMesh["colors"] = decoded.bodyMesh.colors;
      assert.ok(drawn instanceof Float32Array);
      assert.equal(drawn.length, colors.length);
      for (let i: number = 0; i < colors.length; ++i)
        assert.equal(Object.is(drawn[i], colors[i]), true);
      assert.deepEqual(Skin.encode(decoded, identity, encoded.length), encoded);
    }
  });

  test("prepares the typed arrays that an archive holds", (): void => {
    const cold: IAutoMovieHumanPreparedSkin = Skin.prepare(
      mesh,
      frames,
      options,
    );
    assert.ok(cold.bodyMesh.positions instanceof Float32Array);
    assert.ok(cold.bodyMesh.normals instanceof Float32Array);
    assert.ok(cold.bodyMesh.indices instanceof Uint16Array);
    const coldEncoded: Uint8Array<ArrayBuffer> = Skin.encode(
      cold,
      identity,
      maximumBytes,
    );
    assert.deepEqual(coldEncoded, bytes);
  });

  test("narrows indices to 16 bits on compaction where they fit", (): void => {
    const narrowMesh: IAutoMovieMesh = {
      positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
      normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
      indices: new Uint32Array([0, 1, 2]),
      uvs: null,
      skin: null,
    };
    compactHumanSkin({
      ...prepared,
      bodyMesh: narrowMesh,
      eyeMeshes: [],
      mouthMeshes: [],
    });
    assert.deepEqual(narrowMesh.indices, Uint16Array.of(0, 1, 2));

    const wideMesh: IAutoMovieMesh = {
      positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
      normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
      indices: new Uint32Array([0, 1, 70000]),
      uvs: null,
      skin: null,
    };
    compactHumanSkin({
      ...prepared,
      bodyMesh: wideMesh,
      eyeMeshes: [],
      mouthMeshes: [],
    });
    assert.deepEqual(wideMesh.indices, Uint32Array.of(0, 1, 70000));
  });

  test("evaluates a decoded skin as the prepared one, and writes the arrays of neither", (): void => {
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
      const instance: IAutoMovieHumanSkinInstance = skin.instantiate();
      try {
        assert.ok(
          instance.patch({
            values: stateHumanValues({ leftLowerArm: { flexion: 60 }, jawOpen: 0.5, tongueOut: 1 }),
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
    const meshes = (skin: IAutoMovieHumanPreparedSkin): readonly IAutoMovieMesh[] => [
      skin.bodyMesh,
      ...skin.eyeMeshes.map((eye): IAutoMovieMesh => eye.mesh),
      ...skin.mouthMeshes.map(
        (part: IAutoMovieHumanPreparedSkinMouthPart): IAutoMovieMesh => part.mesh,
      ),
    ];
    const before: readonly IAutoMovieMesh[] = structuredClone(meshes(cold));
    const coldOut: ReturnType<typeof evaluate> = evaluate(cold);
    const decodedOut: ReturnType<typeof evaluate> = evaluate(decoded);
    assert.deepEqual(decodedOut.body, coldOut.body);
    assert.deepEqual(decodedOut.lower, coldOut.lower);
    assert.deepEqual(decodedOut.tongue, coldOut.tongue);
    for (const skin of [cold, decoded]) assert.deepEqual(meshes(skin), before);
  });
});
