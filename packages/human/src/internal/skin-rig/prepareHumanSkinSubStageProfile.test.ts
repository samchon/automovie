import type {
  AutoMovieQuaternionTuple,
  IAutoMovieConstructionRealization,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanTongueRest,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieHumanPreparedSkin as Skin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";
import type { IHumanTongueSection } from "../head/mouth-construction/IHumanTongueSection";
import { humanTongueSections } from "../head/mouth-construction/humanTongueSections";
import { readHumanTongueSection } from "../head/mouth-construction/readHumanTongueSection";
import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../test/skin-rig/createHumanSkinTubeFrames";
import { createHumanSkinTubeMesh } from "../test/skin-rig/createHumanSkinTubeMesh";
import type { IHumanHarmonicField } from "./IHumanHarmonicField";
import type { IHumanHarmonicProfile } from "./IHumanHarmonicProfile";
import type { IHumanSkinSubStageProfile } from "./IHumanSkinSubStageProfile";
import type { IHumanTongueRig } from "./IHumanTongueRig";
import type { IHumanVisemeTongue } from "./IHumanVisemeTongue";
import { deriveHumanTongueRig } from "./deriveHumanTongueRig";
import { prepareHumanHarmonicField } from "./prepareHumanHarmonicField";
import { solveHumanVisemeTongues } from "./solveHumanVisemeTongues";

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
      "weights.kernelSetup",
      "weights.evaluateAndPack",
      "weld.coincidentGroups",
      "faceBinding.rimAndContact",
      "faceBinding.tpsWarpAndClassify",
      "faceBinding.subdivide",
      "faceBinding.bindSamples",
      "faceBinding.bindQuery",
      "faceBinding.splitJaw",
      "faceBinding.lidRig",
      "lining.mouthLiningHarmonic",
      "faceUnits.carry",
      "faceUnits.targetShapeFan",
      "faceUnits.visemeJawsAndTongues",
      "faceUnits.jawArticulation",
      "faceUnits.jawDirectFace",
      "mouth.skinPieces",
      "mouth.mucosaColors",
      "model.assemble",
      "model.compact",
      "model.restore",
      "encode.planAndJson",
      "encode.writeTensors",
      "encode.digest",
    ];
    for (const key of expectedKeys) {
      assert.ok(byKey.has(key), `missing sub-stage ${key}`);
    }

    assert.equal(
      byKey.get("weights.kernelSetup")!.counts?.owners,
      mesh.owners.length,
    );
    assert.equal(
      byKey.get("weights.evaluateAndPack")!.counts?.vertices,
      vertexCount,
    );
    assert.equal(
      byKey.get("weld.coincidentGroups")!.counts?.vertices,
      vertexCount,
    );

    const subdivCounts: Readonly<Record<string, number>> =
      byKey.get("faceBinding.subdivide")!.counts!;
    const sampleCounts: Readonly<Record<string, number>> =
      byKey.get("faceBinding.bindSamples")!.counts!;
    assert.equal(sampleCounts.quads, subdivCounts.subdividedQuads);
    assert.ok(sampleCounts.samples! >= sampleCounts.quads!);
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

    const planCounts: Readonly<Record<string, number>> =
      byKey.get("encode.planAndJson")!.counts!;
    const writeCounts: Readonly<Record<string, number>> =
      byKey.get("encode.writeTensors")!.counts!;
    const digestCounts: Readonly<Record<string, number>> =
      byKey.get("encode.digest")!.counts!;
    assert.equal(planCounts.headerBytes! % 8, 0);
    assert.equal(
      8 + planCounts.headerBytes! + planCounts.payloadBytes! + 32,
      profiledBytes.byteLength,
    );
    assert.equal(
      planCounts.u16NormTensors! +
        planCounts.oct16Tensors! +
        planCounts.snorm16Tensors! +
        planCounts.colorTensors! +
        planCounts.directCopyTensors! +
        planCounts.scalarLoopTensors!,
      planCounts.tensors,
    );
    assert.equal(writeCounts.tensors, planCounts.tensors);
    assert.equal(writeCounts.payloadBytes, planCounts.payloadBytes);
    assert.equal(digestCounts.hashedBytes, profiledBytes.byteLength - 32);
    assert.equal(
      digestCounts.sha256Blocks,
      Math.floor((profiledBytes.byteLength - 32) / 64),
    );
  });

  test("emits bodyTransfer and bodyWeights sub-stages including inpaint without changing output bytes", (): void => {
    const finger: IAutoMovieHumanSegmentFrame = frames.get("middle.middle")!;
    const fx: number = finger.origin[0] / 1000;
    const fy: number = finger.origin[1] / 1000;
    const bodyBox: IAutoMovieConstructionRealization.IMesh = {
      owners: ["trunk", "hand", "hand.mirror"],
      positions: [
        -0.5, -2, -0.5, 0.5, -2, -0.5, 0.5, 2, -0.5, -0.5, 2, -0.5,
        -0.5, -2, 0.5, 0.5, -2, 0.5, 0.5, 2, 0.5, -0.5, 2, 0.5,
        fx, fy, -0.5, fx, fy, 0.5,
      ],
      indices: [
        0, 3, 8, 3, 2, 8, 2, 1, 8, 1, 0, 8,
        4, 5, 9, 5, 6, 9, 6, 7, 9, 7, 4, 9,
        0, 1, 5, 0, 5, 4, 2, 3, 7, 2, 7, 6,
        1, 2, 6, 1, 6, 5, 3, 0, 4, 3, 4, 7,
      ],
      coordinates: [
        0, 0, 0, 0, 0, 1, 0, 4000, 1, 0, 4000, 0,
        0, 0, 3, 0, 0, 2, 0, 4000, 2, 0, 4000, 3,
        2, 0, 0, 1, 0, 0,
      ],
    };
    const bodyOptions: Skin.IPrepareOptions = {
      ...face,
      bodyRig: true,
      contact: false,
    };
    const bodyId: string = Skin.identity(bodyBox, frames, bodyOptions);
    const baselineBytes: Uint8Array<ArrayBuffer> = Skin.encode(
      Skin.prepare(bodyBox, frames, bodyOptions),
      bodyId,
      maximumBytes,
    );

    const events: Skin.ISubStageProfile[] = [];
    const profiledPrepared: IAutoMovieHumanPreparedSkin = Skin.prepare(
      bodyBox,
      frames,
      {
        ...bodyOptions,
        onSubStage: (entry: IHumanSkinSubStageProfile): void => {
          events.push(entry);
        },
      },
    );
    const profiledBytes: Uint8Array<ArrayBuffer> = Skin.encode(
      profiledPrepared,
      bodyId,
      maximumBytes,
    );
    assert.deepEqual(profiledBytes, baselineBytes);

    const byKey: Map<string, Skin.ISubStageProfile> = new Map();
    for (const entry of events) {
      assert.ok(Number.isFinite(entry.milliseconds) && entry.milliseconds >= 0);
      byKey.set(`${entry.stage}.${entry.subStage}`, entry);
    }
    for (const key of [
      "bodyTransfer.tpsAndDecode",
      "bodyTransfer.signedMeshBuild",
      "bodyTransfer.kdTreeBuild",
      "bodyTransfer.vertexQuery",
      "bodyTransfer.inpaint",
      "bodyWeights.shareHelpers",
    ]) {
      assert.ok(byKey.has(key), `missing sub-stage ${key}`);
    }

    const vertexCount: number = bodyBox.positions.length / 3;
    const tpsCounts: Readonly<Record<string, number>> =
      byKey.get("bodyTransfer.tpsAndDecode")!.counts!;
    const signedCounts: Readonly<Record<string, number>> =
      byKey.get("bodyTransfer.signedMeshBuild")!.counts!;
    const kdCounts: Readonly<Record<string, number>> =
      byKey.get("bodyTransfer.kdTreeBuild")!.counts!;
    const queryCounts: Readonly<Record<string, number>> =
      byKey.get("bodyTransfer.vertexQuery")!.counts!;
    const inpaintCounts: Readonly<Record<string, number>> =
      byKey.get("bodyTransfer.inpaint")!.counts!;
    assert.ok(tpsCounts.donorVertices! > 0);
    assert.equal(signedCounts.donorVertices, tpsCounts.donorVertices);
    assert.equal(signedCounts.donorTriangles, tpsCounts.donorTriangles);
    assert.equal(kdCounts.donorVertices, tpsCounts.donorVertices);
    assert.equal(queryCounts.totalVertices, vertexCount);
    assert.equal(
      queryCounts.matchedVertices! + queryCounts.missingVertices!,
      queryCounts.eligibleVertices,
    );
    assert.equal(inpaintCounts.missingVertices, queryCounts.missingVertices);
    assert.equal(byKey.get("bodyWeights.shareHelpers")!.counts?.stride, 8);
  });

  test("counts harmonic patches, unknowns, edges, solves and CG iterations on an analytic Dirichlet square", (): void => {
    // Unit square [0,1]^2 with 4 boundary corners (0..3) and 1 interior center
    // vertex (4) triangulated symmetrically into 4 right triangles.
    const positions: readonly number[] = [
      0, 0, 0,
      1, 0, 0,
      1, 1, 0,
      0, 1, 0,
      0.5, 0.5, 0,
    ];
    const indices: readonly number[] = [
      0, 1, 4,
      1, 2, 4,
      2, 3, 4,
      3, 0, 4,
    ];
    const coincident: Int32Array = Int32Array.from([0, 1, 2, 3, 4]);
    const free: Uint8Array = Uint8Array.from([0, 0, 0, 0, 1]);

    const profile: IHumanHarmonicProfile = {
      patches: 0,
      unknowns: 0,
      edges: 0,
      solves: 0,
      iterations: 0,
    };
    const baselineField: IHumanHarmonicField | null = prepareHumanHarmonicField(
      positions,
      indices,
      coincident,
      free,
    );
    const profiledField: IHumanHarmonicField | null = prepareHumanHarmonicField(
      positions,
      indices,
      coincident,
      free,
      undefined,
      profile,
    );
    assert.ok(baselineField !== null);
    assert.ok(profiledField !== null);
    assert.equal(profile.patches, 1);
    assert.equal(profile.unknowns, 1);
    assert.equal(profile.edges, 4);
    assert.equal(profile.solves, 0);
    assert.equal(profile.iterations, 0);

    // Analytic harmonic fields u(x,y) = 2x + 3y + 1 and v(x,y) = 5x - 2y.
    const boundaryU: readonly number[] = [1, 3, 6, 4, 0];
    const boundaryV: readonly number[] = [0, 5, 3, -2, 0];
    const rhsU: Float64Array = new Float64Array(1);
    const rhsV: Float64Array = new Float64Array(1);
    profiledField.boundary((i: number, v: number, w: number): void => {
      rhsU[i] = rhsU[i]! + w * boundaryU[v]!;
      rhsV[i] = rhsV[i]! + w * boundaryV[v]!;
    });

    const baseU: Float64Array = baselineField.solve(rhsU);
    const profU: Float64Array = profiledField.solve(rhsU);
    const baseV: Float64Array = baselineField.solve(rhsV);
    const profV: Float64Array = profiledField.solve(rhsV);

    assert.deepEqual(profU, baseU);
    assert.deepEqual(profV, baseV);
    assert.notEqual(profU, profV);
    assert.ok(Math.abs(profU[0]! - 3.5) <= 1e-12);
    assert.ok(Math.abs(profV[0]! - 1.5) <= 1e-12);
    assert.equal(profile.solves, 2);
    assert.equal(profile.iterations, 2);
  });

  test("counts viseme tongue sign boxes, LM iterations and reach calls without altering poses", (): void => {
    const tongue: IAutoMovieHumanTongueRest = {
      tip: 60,
      back: 10,
      tipTop: 8,
      dorsum: 22,
      floor: 0,
      margin: [
        [15, 18],
        [30, 17],
        [45, 13],
        [58, 6],
      ],
      molars: 30,
    };
    const jaw: {
      position: readonly number[];
      rotation: AutoMovieQuaternionTuple;
    } = {
      position: [-0.03, 0.02, 0],
      rotation: [0, 0, 0, 1],
    };
    const sections: IHumanTongueSection[] = humanTongueSections(tongue);
    const tipY: number = sections.at(-1)!.centre;
    const molarSection: IHumanTongueSection = readHumanTongueSection(
      sections,
      20 / 50,
    );
    const dorsumY: number = molarSection.centre + molarSection.up;
    const roof: (
      x: number,
      y: number,
    ) => {
      x: number;
      y: number;
      width: number;
      up: number;
      down: number;
      sweep: number;
    } = (
      x: number,
      y: number,
    ): {
      x: number;
      y: number;
      width: number;
      up: number;
      down: number;
      sweep: number;
    } => ({
      x,
      y: y - 4,
      width: 20,
      up: 4,
      down: 20,
      sweep: 0,
    });
    const mouthGeometry: Pick<
      IAutoMovieHumanOralAnatomy,
      "edge" | "ridge" | "palate" | "cavity"
    > = {
      edge: [62, tipY + 2.5],
      ridge: [57, tipY + 5],
      palate: [43, tipY + 9],
      cavity: [
        roof(60, tipY + 6),
        roof(50, tipY + 8),
        roof(30, dorsumY + 2.5),
      ],
    };
    const rig: IHumanTongueRig = deriveHumanTongueRig(tongue, 0, jaw);

    const baseline: IHumanVisemeTongue[] = solveHumanVisemeTongues({
      rig,
      tongue,
      mouth: mouthGeometry,
      jaw,
      jaws: [],
    });
    const counts: {
      signBoxes: number;
      lmIterations: number;
      reachCalls: number;
    } = {
      signBoxes: 0,
      lmIterations: 0,
      reachCalls: 0,
    };
    const profiled: IHumanVisemeTongue[] = solveHumanVisemeTongues({
      rig,
      tongue,
      mouth: mouthGeometry,
      jaw,
      jaws: [],
      counts,
    });

    assert.deepEqual(profiled, baseline);
    assert.equal(profiled.length, 7);
    assert.ok(counts.signBoxes >= 7);
    assert.ok(counts.lmIterations >= 7);
    assert.ok(counts.reachCalls > counts.lmIterations);
  });
});
