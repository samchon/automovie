import type {
  IAutoMovieConstructionRealization,
  IAutoMovieHumanPreparedSkin,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieHumanPreparedSkin as Skin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";
import type { IAutoMovieHumanSegmentFrame } from "../../typings/IAutoMovieHumanSegmentFrame";
import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../test/skin-rig/createHumanSkinTubeFrames";
import { createHumanSkinTubeMesh } from "../test/skin-rig/createHumanSkinTubeMesh";
import type { IHumanSkinSubStageProfile } from "./IHumanSkinSubStageProfile";

describe("human skin opt-in sub-stage profiling", (): void => {
  const mesh: IAutoMovieConstructionRealization.IMesh =
    createHumanSkinTubeMesh();
  const frames: Map<string, IAutoMovieHumanSegmentFrame> =
    createHumanSkinTubeFrames();
  const face: ReturnType<typeof createHumanSkinTubeFace> =
    createHumanSkinTubeFace();
  const { tip, tipTop, molars, dorsum }: typeof face.mouth.tongue =
    face.mouth.tongue;
  const baseOptions: Skin.IPrepareOptions = {
    ...face,
    eyePieces: [
      {
        name: "eye.globe",
        positions: [0.092, 1.58, 0.032, 0.08, 1.592, 0.032, 0.068, 1.58, 0.032],
        indices: [0, 1, 2],
      },
      {
        name: "eye.globe.mirror",
        positions: [
          0.092, 1.58, -0.032, 0.08, 1.592, -0.032, 0.068, 1.58, -0.032,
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
  const maximumBytes: number = 64 * 1024 ** 2;

  test("keeps identity and encoded archive bytes identical while emitting bounded sub-stages", (): void => {
    const baselineIdentity: string = Skin.identity(mesh, frames, baseOptions);
    const profiledIdentity: string = Skin.identity(mesh, frames, {
      ...baseOptions,
      onSubStage: (): void => {
        assert.fail("identity hashing must not invoke onSubStage");
      },
    });
    assert.equal(profiledIdentity, baselineIdentity);

    const baselinePrepared: IAutoMovieHumanPreparedSkin = Skin.prepare(
      mesh,
      frames,
      baseOptions,
    );
    const baselineBytes: Uint8Array<ArrayBuffer> = Skin.encode(
      baselinePrepared,
      baselineIdentity,
      maximumBytes,
    );

    const events: Skin.ISubStageProfile[] = [];
    const onSubStage: (entry: IHumanSkinSubStageProfile) => void = (
      entry: IHumanSkinSubStageProfile,
    ): void => {
      events.push(entry);
    };
    const profiledPrepared: IAutoMovieHumanPreparedSkin = Skin.prepare(
      mesh,
      frames,
      {
        ...baseOptions,
        onSubStage,
      },
    );
    const profiledBytes: Uint8Array<ArrayBuffer> = Skin.encode(
      profiledPrepared,
      profiledIdentity,
      maximumBytes,
      { onSubStage },
    );

    assert.deepEqual(profiledBytes, baselineBytes);
    assert.equal(
      profiledPrepared.stages.length,
      baselinePrepared.stages.length,
    );

    const byKey: Map<string, Skin.ISubStageProfile> = new Map();
    for (const entry of events) {
      assert.ok(
        Number.isFinite(entry.milliseconds) && entry.milliseconds >= 0,
        `${entry.stage}.${entry.subStage} milliseconds=${entry.milliseconds}`,
      );
      if (entry.counts !== undefined) {
        for (const [metric, value] of Object.entries(entry.counts)) {
          assert.ok(
            Number.isFinite(value) && value >= 0,
            `${entry.stage}.${entry.subStage}.${metric}=${value}`,
          );
        }
      }
      const key: string = `${entry.stage}.${entry.subStage}`;
      assert.ok(!byKey.has(key), `duplicate sub-stage emission ${key}`);
      byKey.set(key, entry);
    }

    const vertexCount: number = mesh.positions.length / 3;
    const expectedKeys: readonly string[] = [
      "bodyWeights.heat",
      "faceBinding.rimAndContact",
      "faceBinding.tpsWarpAndClassify",
      "faceBinding.surfaceFit",
      "faceBinding.subdivide",
      "faceBinding.splitJaw",
      "faceBinding.lidRig",
      "lining.mouthLiningHarmonic",
      "faceUnits.carry",
      "faceUnits.targetShapeFan",
      "faceUnits.jawArticulation",
      "faceUnits.jawDirectFace",
      "mouth.skinPieces",
      "mouth.mucosaColors",
      "model.assemble",
      "model.compact",
      "model.restore",
      "encode.store",
      "encode.write",
    ];
    for (const key of expectedKeys) {
      assert.ok(byKey.has(key), `missing sub-stage ${key}`);
    }

    assert.equal(byKey.get("bodyWeights.heat")!.counts?.vertices, vertexCount);

    const subdivCounts: Readonly<Record<string, number>> =
      byKey.get("faceBinding.subdivide")!.counts!;
    assert.ok(subdivCounts.subdividedQuads! > 0);
    // Every vertex of the subdivision reads at least one of the donor's.
    assert.ok(subdivCounts.stencilEntries! >= subdivCounts.subdividedVertices!);
    if ((byKey.get("faceBinding.lidRig")!.counts?.lidSides ?? 0) > 0) {
      assert.ok(byKey.has("faceBinding.lidWeighAndHarmonic"));
      assert.ok(byKey.has("faceUnits.lidTargets"));
    }

    assert.equal(
      byKey.get("mouth.skinPieces")!.counts?.pieces,
      baseOptions.mouthPieces!.length,
    );
    assert.equal(
      byKey.get("mouth.mucosaColors")!.counts?.vertices,
      vertexCount,
    );
    assert.equal(
      byKey.get("model.assemble")!.counts?.parts,
      1 + baseOptions.eyePieces!.length + baseOptions.mouthPieces!.length,
    );

    assert.equal(
      byKey.get("encode.store")!.counts?.meshes,
      1 + baseOptions.eyePieces!.length + baseOptions.mouthPieces!.length,
    );
    assert.equal(byKey.get("encode.write")!.counts?.bytes, profiledBytes.byteLength);
  });
});
