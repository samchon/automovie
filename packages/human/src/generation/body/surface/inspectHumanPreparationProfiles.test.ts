import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreConstruction } from "@automovie/core";
import type {
  IAutoMovieConstruction,
  IAutoMovieConstructionKnot,
  IAutoMovieConstructionOutline,
  IAutoMovieConstructionRealization,
  IAutoMovieConstructionView,
} from "@automovie/interface";

import type { IHumanSkinSubStageProfile } from "../../../internal/skin-rig/IHumanSkinSubStageProfile";
import type { IHumanConstructionProfile } from "./IHumanConstructionProfile";
import type { IHumanPreparationProfileDiagnostics } from "./IHumanPreparationProfileDiagnostics";
import { createHumanConstructionPhaseTimer } from "../../anatomy/createHumanConstructionPhaseTimer";
import { createHumanConstructionProfile } from "./createHumanConstructionProfile";
import { extractHumanPreparationProfiles } from "./extractHumanPreparationProfiles";
import { inspectHumanPreparationProfiles } from "./inspectHumanPreparationProfiles";

function syntheticCylinderConstruction(): IAutoMovieConstruction {
  const stations: readonly number[] = [0, 0.025, 0.05, 0.075, 0.1];
  const radius: number = 0.02;
  const ellipseShoulder: number = Math.SQRT2 - 1;
  function makeOutline(sign: 1 | -1): IAutoMovieConstructionOutline {
    return {
      knots: stations.map(
        (station: number, index: number): IAutoMovieConstructionKnot => ({
          site: `tube ${index}`,
          station,
          value: sign * radius,
        }),
      ),
    };
  }
  const root: IAutoMovieConstructionView = {
    type: "view",
    name: "synthetic.tube",
    axis: {
      type: "straight",
      origin: { x: 0, y: 0, z: 0 },
      u: { x: 1, y: 0, z: 0 },
      v: { x: 0, y: 1, z: 0 },
    },
    stations: [...stations],
    front: { positive: makeOutline(1), negative: makeOutline(-1) },
    side: { positive: makeOutline(1), negative: makeOutline(-1) },
    fullness: {
      type: "shoulder",
      shoulder: {
        knots: [
          { site: "tube shoulder 0", station: 0, value: ellipseShoulder },
          { site: "tube shoulder 1", station: 0.1, value: ellipseShoulder },
        ],
      },
      departures: null,
    },
    pole: "open",
    order: 8,
    samples: 24,
  };
  return { name: "synthetic.body", root };
}

function buildCompleteConstructionProfile(): IHumanConstructionProfile {
  const profile: IHumanConstructionProfile = createHumanConstructionProfile();
  let clock: number = 0;
  const timer: ReturnType<typeof createHumanConstructionPhaseTimer> =
    createHumanConstructionPhaseTimer(profile, (): number => clock);
  timer.measure("leaf.swept", (): void => {
    timer.measure("leaf.swept.directRing", (): void => {
      clock += 2;
    });
  });
  timer.measure("leaf.part", (): void => {
    clock += 3;
  });
  timer.measure("rootMerge.register", (): void => {
    timer.measure("rootMerge.register.bounds", (): void => {
      clock += 0.25;
    });
    timer.measure("rootMerge.register.directRing", (): void => {
      clock += 0.25;
    });
  });
  timer.measure("mouth.cut", (): void => {
    timer.measure("mouth.cut.readInputs", (): void => {
      clock += 0.5;
    });
  });
  timer.measure("eye.cut", (): void => {
    timer.measure("eye.cut.pocketPart", (): void => {
      clock += 0.25;
    });
    timer.measure("eye.cut.eyelidPort", (): void => {
      clock += 0.25;
    });
  });
  profile.stages.push(
    { stage: "assemble", milliseconds: 1 },
    { stage: "constructionFrom", milliseconds: 6.5 },
    { stage: "eyePieces", milliseconds: 0.5 },
    { stage: "mouthPieces", milliseconds: 0.5 },
  );
  profile.families.push({
    family: "synthetic.tube",
    milliseconds: 5,
    sweptMs: 2,
    domedMs: 0,
    foldedMs: 0,
    partMs: 3,
    stationsIn: 5,
    stationsSwept: 5,
    stationsDomed: 5,
    stationsOut: 5,
    loftsBuilt: 1,
    reusedProbePart: true,
    reusedProbeLoft: true,
    skippedTurnScan: true,
    reusedCluster: false,
  });
  profile.clusterCache = {
    leafHits: 0,
    leafMisses: 1,
    nailHits: 0,
    nailMisses: 0,
    rootRegisterHits: 0,
    rootRegisterMisses: 1,
    trunkLoftHits: 0,
    trunkLoftMisses: 1,
    mouthCutHits: 0,
    mouthCutMisses: 1,
    eyeCutHits: 0,
    eyeCutMisses: 1,
  };
  profile.pieces.push({
    owner: "synthetic.piece",
    vertices: 12,
    triangles: 20,
  });
  profile.resolverReads = 10;
  profile.resolverHits = 6;
  profile.uniqueResolvers = 1;
  profile.viewLoftsBuilt = 1;
  profile.viewLoftsCached = 1;
  profile.rootRegisterCalls = 0;
  profile.rootRegisterCacheHits = 0;
  profile.digitNailsBuilt = 0;
  profile.digitNailsCacheHits = 0;
  profile.eyeGlobesReflected = 1;
  return profile;
}

function buildCompleteSkinProfile(): {
  readonly subStages: readonly IHumanSkinSubStageProfile[];
  readonly archiveBytes: number;
} {
  const headerBytes: number = 128;
  const payloadBytes: number = 512;
  const hashedBytes: number = 8 + headerBytes + payloadBytes;
  const archiveBytes: number = hashedBytes + 32;
  const subStages: readonly IHumanSkinSubStageProfile[] = [
    {
      stage: "weights",
      subStage: "kernelSetup",
      milliseconds: 0.4,
      counts: { owners: 1, canonicalJoints: 2, paletteJoints: 2 },
    },
    {
      stage: "weights",
      subStage: "evaluateAndPack",
      milliseconds: 0.6,
      counts: { vertices: 12 },
    },
    {
      stage: "weld",
      subStage: "coincidentGroups",
      milliseconds: 0.2,
      counts: { vertices: 12, weldedGroups: 0, weldedVertices: 0 },
    },
    {
      stage: "bodyTransfer",
      subStage: "vertexQuery",
      milliseconds: 1.2,
      counts: { totalVertices: 12, matchedVertices: 12, missingVertices: 0 },
    },
    {
      stage: "bodyWeights",
      subStage: "shareHelpers",
      milliseconds: 0.3,
      counts: { vertices: 12, stride: 4, paletteJoints: 2 },
    },
    {
      stage: "faceBinding",
      subStage: "bindQuery",
      milliseconds: 1.5,
      counts: { vertices: 12, eigenSolves: 4 },
    },
    {
      stage: "lining",
      subStage: "mouthLiningHarmonic",
      milliseconds: 0.3,
      counts: { liningVertices: 6, harmonicSolves: 1 },
    },
    {
      stage: "faceUnits",
      subStage: "carry",
      milliseconds: 0.8,
      counts: { carriedTargets: 2, boundVertices: 12 },
    },
    {
      stage: "model",
      subStage: "compact",
      milliseconds: 0.5,
      counts: { bodyVertices: 12, bodyTargets: 2 },
    },
    {
      stage: "encode",
      subStage: "planAndJson",
      milliseconds: 0.4,
      counts: {
        tensors: 4,
        headerBytes,
        payloadBytes,
        directCopyTensors: 4,
      },
    },
    {
      stage: "encode",
      subStage: "writeTensors",
      milliseconds: 0.3,
      counts: {
        tensors: 4,
        payloadBytes,
        totalElements: 128,
      },
    },
    {
      stage: "encode",
      subStage: "digest",
      milliseconds: 0.2,
      counts: {
        hashedBytes,
        sha256Blocks: Math.floor(hashedBytes / 64),
      },
    },
  ];
  return { subStages, archiveBytes };
}

function buildCompleteWorkerProfile(workerCount: number = 1): Record<string, unknown> {
  return {
    workerCount,
    deferReady: true,
    spawnMs: 1.2,
    readyWaitMs: 3.4,
    sharedPackMs: 0.5,
    closeMs: 0.7,
    fitRegions: {
      calls: 1,
      items: 6,
      queueBatches: 0,
      sliceBatches: 1,
      totalMs: 4.5,
      waitMs: 4.1,
      drainMs: 0.2,
    },
    initBake: {
      calls: 1,
      totalMs: 0.6,
      waitMs: 0.5,
    },
    sampleWaves: {
      calls: 3,
      items: 10,
      queueBatches: 0,
      sliceBatches: 3,
      totalMs: 8.2,
      waitMs: 7.5,
      drainMs: 0.4,
      maxWaveRequests: 4,
      minWaveRequests: 2,
    },
    clearBake: {
      calls: 1,
      totalMs: 0.3,
      waitMs: 0.2,
    },
    perWorker: [
      {
        workerId: 0,
        fitTasks: 6,
        sampleRequests: 10,
        distinctJobs: [0, 1],
        transferableBuffers: 10,
      },
    ],
    truncated: false,
  };
}

describe("inspectHumanPreparationProfiles", (): void => {
  test("propagates every construction, core realization, skin/archive, and worker counter end-to-end without changing realized mesh", (): void => {
    const construction: IAutoMovieConstruction =
      syntheticCylinderConstruction();
    const unprofiled: IAutoMovieConstructionRealization.IRealization =
      AutoMovieCoreConstruction.realize(construction, { chord: 0.005 });
    const realizationProfile: AutoMovieCoreConstruction.IRealizationProfile =
      AutoMovieCoreConstruction.createRealizationProfile();
    const profiled: IAutoMovieConstructionRealization.IRealization =
      AutoMovieCoreConstruction.realize(construction, {
        chord: 0.005,
        profile: realizationProfile,
      });

    assert.deepEqual(profiled.mesh, unprofiled.mesh);
    assert.deepEqual(profiled.diagnostics, unprofiled.diagnostics);

    const constructionProfile: IHumanConstructionProfile =
      buildCompleteConstructionProfile();
    const skinSample: {
      readonly subStages: readonly IHumanSkinSubStageProfile[];
      readonly archiveBytes: number;
    } = buildCompleteSkinProfile();
    const workerSample: Record<string, unknown> = buildCompleteWorkerProfile(1);

    const parityZeroWireStages: readonly Record<string, unknown>[] = JSON.parse(
      JSON.stringify([
        { phase: "construction", elapsedMs: 5 },
        { phase: "realization", elapsedMs: 12 },
        { phase: "construction.profile", profile: constructionProfile },
        { phase: "realization.profile", profile: realizationProfile },
        { phase: "prepare", elapsedMs: 14 },
        { phase: "encode", elapsedMs: 15 },
        { phase: "skin.profile", profile: { subStages: skinSample.subStages } },
        {
          phase: "worker.profile",
          profile: { ...workerSample, workerCount: 0, perWorker: [] },
        },
      ]),
    ) as readonly Record<string, unknown>[];
    const parityOneWireStages: readonly Record<string, unknown>[] = JSON.parse(
      JSON.stringify([
        { phase: "construction", elapsedMs: 5 },
        { phase: "encode", elapsedMs: 15 },
        { phase: "worker.profile", profile: workerSample },
      ]),
    ) as readonly Record<string, unknown>[];

    const extractedZero: ReturnType<typeof extractHumanPreparationProfiles> =
      extractHumanPreparationProfiles(parityZeroWireStages);
    const extractedOne: ReturnType<typeof extractHumanPreparationProfiles> =
      extractHumanPreparationProfiles(parityOneWireStages);
    const diagnostics: IHumanPreparationProfileDiagnostics =
      inspectHumanPreparationProfiles(
        extractedZero.constructionProfile,
        extractedZero.realizationProfile,
        extractedZero.skinProfile,
        skinSample.archiveBytes,
        extractedOne.workerProfile,
        1,
      );

    assert.equal(diagnostics.constructionPresent, true);
    assert.equal(diagnostics.realizationPresent, true);
    assert.equal(diagnostics.skinPresent, true);
    assert.equal(diagnostics.workerPresent, true);
    assert.equal(diagnostics.complete, true);
    assert.equal(diagnostics.missing.length, 0);
    assert.equal(diagnostics.summary.constructionStages, 4);
    assert.equal(diagnostics.summary.constructionPhases, 11);
    assert.equal(diagnostics.summary.constructionFamilies, 1);
    assert.equal(diagnostics.summary.constructionPieces, 1);
    assert.equal(
      diagnostics.summary.realizationFaces,
      realizationProfile.counters.faces,
    );
    assert.equal(
      diagnostics.summary.realizationVertices,
      realizationProfile.counters.verticesTotal,
    );
    assert.equal(
      diagnostics.summary.realizationTriangles,
      realizationProfile.counters.trianglesTotal,
    );
    assert.equal(diagnostics.summary.skinSubStages, skinSample.subStages.length);
    assert.equal(diagnostics.summary.skinStages, 9);
    assert.equal(diagnostics.summary.skinEncodeSubStages, 3);
    assert.equal(
      diagnostics.summary.skinEncodeHashedBytes,
      skinSample.archiveBytes - 32,
    );
    assert.equal(diagnostics.summary.workerCount, 1);
    assert.equal(diagnostics.summary.workerFitItems, 6);
    assert.equal(diagnostics.summary.workerSampleItems, 10);
    assert.equal(diagnostics.summary.workerSampleWaves, 3);
    assert.equal(diagnostics.summary.workerInitBakeCalls, 1);
    assert.equal(diagnostics.summary.workerClearBakeCalls, 1);
    assert.equal(diagnostics.summary.workerPerWorkerEntries, 1);
    assert.equal(diagnostics.summary.workerTruncated, false);
    assert.ok(diagnostics.summary.realizationPhases > 0);
    assert.ok(diagnostics.summary.realizationFamilies > 0);
    const extractedRealization: AutoMovieCoreConstruction.IRealizationProfile =
      extractedZero.realizationProfile as unknown as AutoMovieCoreConstruction.IRealizationProfile;
    const phaseSum: number = Object.values(extractedRealization.phases).reduce(
      (
        sum: number,
        entry: AutoMovieCoreConstruction.IRealizationPhaseProfile,
      ): number => sum + entry.exclusiveMs,
      0,
    );
    const familySum: number = Object.values(
      extractedRealization.families,
    ).reduce(
      (
        sum: number,
        entry: AutoMovieCoreConstruction.IRealizationFamilyProfile,
      ): number => sum + entry.exclusiveMs,
      0,
    );
    assert.ok(Math.abs(phaseSum - extractedRealization.totalMs) <= 1e-6);
    assert.ok(Math.abs(familySum - extractedRealization.totalMs) <= 1e-6);
  });

  test("detects missing construction, realization, skin, and worker profile payloads cleanly", (): void => {
    const diagnostics: IHumanPreparationProfileDiagnostics =
      inspectHumanPreparationProfiles(null, null, null, null, null, 1);

    assert.equal(diagnostics.constructionPresent, false);
    assert.equal(diagnostics.realizationPresent, false);
    assert.equal(diagnostics.skinPresent, false);
    assert.equal(diagnostics.workerPresent, false);
    assert.equal(diagnostics.complete, false);
    assert.ok(
      diagnostics.missing.some((entry: string): boolean =>
        entry.includes("constructionProfile: missing payload"),
      ),
    );
    assert.ok(
      diagnostics.missing.some((entry: string): boolean =>
        entry.includes("realizationProfile: missing payload"),
      ),
    );
    assert.ok(
      diagnostics.missing.some((entry: string): boolean =>
        entry.includes("skinProfile: missing payload"),
      ),
    );
    assert.ok(
      diagnostics.missing.some((entry: string): boolean =>
        entry.includes("workerProfile: missing payload from parity-w1"),
      ),
    );
  });

  test("detects omitted construction stages, missing leaf breakdown fields, and invalid counters", (): void => {
    const realizationProfile: AutoMovieCoreConstruction.IRealizationProfile =
      AutoMovieCoreConstruction.createRealizationProfile();
    AutoMovieCoreConstruction.realize(syntheticCylinderConstruction(), {
      chord: 0.005,
      profile: realizationProfile,
    });
    const skinSample: {
      readonly subStages: readonly IHumanSkinSubStageProfile[];
      readonly archiveBytes: number;
    } = buildCompleteSkinProfile();
    const brokenConstruction: Record<string, unknown> = JSON.parse(
      JSON.stringify(buildCompleteConstructionProfile()),
    ) as Record<string, unknown>;
    brokenConstruction.stages = [
      { stage: "assemble", milliseconds: 1 },
      { stage: "constructionFrom", milliseconds: 5 },
      { stage: "eyePieces", milliseconds: 0.5 },
    ];
    brokenConstruction.families = [
      { family: "synthetic.tube", milliseconds: 5 },
    ];
    brokenConstruction.resolverReads = 2;
    brokenConstruction.resolverHits = 5;
    delete brokenConstruction.viewLoftsCached;

    const diagnostics: IHumanPreparationProfileDiagnostics =
      inspectHumanPreparationProfiles(
        brokenConstruction,
        realizationProfile,
        { subStages: skinSample.subStages },
        skinSample.archiveBytes,
        buildCompleteWorkerProfile(1),
        1,
      );

    assert.equal(diagnostics.complete, false);
    assert.ok(
      diagnostics.missing.some((entry: string): boolean =>
        entry.includes('missing "mouthPieces" stage'),
      ),
    );
    assert.ok(
      diagnostics.missing.some((entry: string): boolean =>
        entry.includes("per-family leaf breakdown counters"),
      ),
    );
    assert.ok(
      diagnostics.missing.some((entry: string): boolean =>
        entry.includes("constructionProfile.viewLoftsCached"),
      ),
    );
    assert.ok(
      diagnostics.missing.some((entry: string): boolean =>
        entry.includes("resolverHits (5) exceeded resolverReads (2)"),
      ),
    );
  });

  test("detects any dropped realization aggregate counter, family counter, or empty mesh totals", (): void => {
    const baseConstruction: IHumanConstructionProfile =
      buildCompleteConstructionProfile();
    const baseRealization: AutoMovieCoreConstruction.IRealizationProfile =
      AutoMovieCoreConstruction.createRealizationProfile();
    AutoMovieCoreConstruction.realize(syntheticCylinderConstruction(), {
      chord: 0.005,
      profile: baseRealization,
    });
    const skinSample: {
      readonly subStages: readonly IHumanSkinSubStageProfile[];
      readonly archiveBytes: number;
    } = buildCompleteSkinProfile();
    const baseWorker: Record<string, unknown> = buildCompleteWorkerProfile(1);

    const counterKeys: readonly string[] = Object.keys(
      baseRealization.counters,
    );
    assert.ok(counterKeys.length >= 29);
    for (const key of counterKeys) {
      const mutated: Record<string, unknown> = JSON.parse(
        JSON.stringify(baseRealization),
      ) as Record<string, unknown>;
      const counters: Record<string, unknown> = mutated.counters as Record<
        string,
        unknown
      >;
      delete counters[key];
      const diagnostics: IHumanPreparationProfileDiagnostics =
        inspectHumanPreparationProfiles(
          baseConstruction,
          mutated,
          { subStages: skinSample.subStages },
          skinSample.archiveBytes,
          baseWorker,
          1,
        );
      assert.equal(diagnostics.complete, false);
      assert.ok(
        diagnostics.missing.some((entry: string): boolean =>
          entry.includes(`realizationProfile.counters.${key}`),
        ),
        `expected missing counter ${key} to be reported`,
      );
    }

    const zeroMesh: Record<string, unknown> = JSON.parse(
      JSON.stringify(baseRealization),
    ) as Record<string, unknown>;
    const zeroCounters: Record<string, unknown> = zeroMesh.counters as Record<
      string,
      unknown
    >;
    zeroCounters.faces = 0;
    zeroCounters.meshFacesDrawn = 0;
    zeroCounters.verticesTotal = 0;
    zeroCounters.trianglesTotal = 0;
    const families: Record<string, Record<string, unknown>> =
      zeroMesh.families as Record<string, Record<string, unknown>>;
    const firstFamilyName: string = Object.keys(families)[0]!;
    delete families[firstFamilyName]!.railExplainCacheHits;

    const diagnostics: IHumanPreparationProfileDiagnostics =
      inspectHumanPreparationProfiles(
        baseConstruction,
        zeroMesh,
        { subStages: skinSample.subStages },
        skinSample.archiveBytes,
        baseWorker,
        1,
      );

    assert.equal(diagnostics.complete, false);
    assert.ok(
      diagnostics.missing.some((entry: string): boolean =>
        entry.includes("realizationProfile.counters.faces: expected > 0"),
      ),
    );
    assert.ok(
      diagnostics.missing.some((entry: string): boolean =>
        entry.includes(
          "realizationProfile.counters.meshFacesDrawn: expected > 0",
        ),
      ),
    );
    assert.ok(
      diagnostics.missing.some((entry: string): boolean =>
        entry.includes(
          "realizationProfile.counters.verticesTotal: expected > 0",
        ),
      ),
    );
    assert.ok(
      diagnostics.missing.some((entry: string): boolean =>
        entry.includes(
          "realizationProfile.counters.trianglesTotal: expected > 0",
        ),
      ),
    );
    assert.ok(
      diagnostics.missing.some((entry: string): boolean =>
        entry.includes(
          `realizationProfile.families.${firstFamilyName}.railExplainCacheHits`,
        ),
      ),
    );
  });

  test("detects missing skin sub-stages, omitted archive encode phases, and archive byte mismatches", (): void => {
    const baseConstruction: IHumanConstructionProfile =
      buildCompleteConstructionProfile();
    const baseRealization: AutoMovieCoreConstruction.IRealizationProfile =
      AutoMovieCoreConstruction.createRealizationProfile();
    AutoMovieCoreConstruction.realize(syntheticCylinderConstruction(), {
      chord: 0.005,
      profile: baseRealization,
    });
    const skinSample: {
      readonly subStages: readonly IHumanSkinSubStageProfile[];
      readonly archiveBytes: number;
    } = buildCompleteSkinProfile();
    const baseWorker: Record<string, unknown> = buildCompleteWorkerProfile(1);

    const emptySkin: IHumanPreparationProfileDiagnostics =
      inspectHumanPreparationProfiles(
        baseConstruction,
        baseRealization,
        { subStages: [] },
        skinSample.archiveBytes,
        baseWorker,
        1,
      );
    assert.equal(emptySkin.complete, false);
    assert.ok(
      emptySkin.missing.some((entry: string): boolean =>
        entry.includes("skinProfile.subStages: expected at least one sub-stage"),
      ),
    );

    const requiredStages: readonly string[] = [
      "weights",
      "weld",
      "bodyTransfer",
      "bodyWeights",
      "faceBinding",
      "lining",
      "faceUnits",
      "model",
      "encode",
    ];
    for (const omitted of requiredStages) {
      const reduced: readonly IHumanSkinSubStageProfile[] =
        skinSample.subStages.filter(
          (entry: IHumanSkinSubStageProfile): boolean =>
            entry.stage !== omitted,
        );
      const result: IHumanPreparationProfileDiagnostics =
        inspectHumanPreparationProfiles(
          baseConstruction,
          baseRealization,
          { subStages: reduced },
          skinSample.archiveBytes,
          baseWorker,
          1,
        );
      assert.equal(result.complete, false);
      assert.ok(
        result.missing.some((entry: string): boolean =>
          entry.includes(`skinProfile.subStages: missing "${omitted}" stage`),
        ),
        `expected omitted stage ${omitted} to be reported`,
      );
    }

    const withoutDigest: readonly IHumanSkinSubStageProfile[] =
      skinSample.subStages.filter(
        (entry: IHumanSkinSubStageProfile): boolean =>
          !(entry.stage === "encode" && entry.subStage === "digest"),
      );
    const missingDigest: IHumanPreparationProfileDiagnostics =
      inspectHumanPreparationProfiles(
        baseConstruction,
        baseRealization,
        { subStages: withoutDigest },
        skinSample.archiveBytes,
        baseWorker,
        1,
      );
    assert.equal(missingDigest.complete, false);
    assert.ok(
      missingDigest.missing.some((entry: string): boolean =>
        entry.includes('missing archive "encode.digest" sub-stage'),
      ),
    );

    const brokenArchiveSizes: IHumanSkinSubStageProfile[] = JSON.parse(
      JSON.stringify(skinSample.subStages),
    ) as IHumanSkinSubStageProfile[];
    const writeIndex: number = brokenArchiveSizes.findIndex(
      (entry: IHumanSkinSubStageProfile): boolean =>
        entry.stage === "encode" && entry.subStage === "writeTensors",
    );
    const digestIndex: number = brokenArchiveSizes.findIndex(
      (entry: IHumanSkinSubStageProfile): boolean =>
        entry.stage === "encode" && entry.subStage === "digest",
    );
    brokenArchiveSizes[writeIndex] = {
      ...brokenArchiveSizes[writeIndex]!,
      counts: {
        tensors: 3,
        payloadBytes: 400,
        totalElements: 128,
      },
    };
    brokenArchiveSizes[digestIndex] = {
      ...brokenArchiveSizes[digestIndex]!,
      counts: {
        hashedBytes: 700,
        sha256Blocks: 10,
      },
    };
    const sizeMismatch: IHumanPreparationProfileDiagnostics =
      inspectHumanPreparationProfiles(
        baseConstruction,
        baseRealization,
        { subStages: brokenArchiveSizes },
        skinSample.archiveBytes + 16,
        baseWorker,
        1,
      );
    assert.equal(sizeMismatch.complete, false);
    assert.ok(
      sizeMismatch.missing.some((entry: string): boolean =>
        entry.includes("skinProfile.encode tensor count mismatch"),
      ),
    );
    assert.ok(
      sizeMismatch.missing.some((entry: string): boolean =>
        entry.includes("skinProfile.encode payloadBytes mismatch"),
      ),
    );
    assert.ok(
      sizeMismatch.missing.some((entry: string): boolean =>
        entry.includes(
          "skinProfile.encode hashedBytes (700) !== 8 + headerBytes",
        ),
      ),
    );
    assert.ok(
      sizeMismatch.missing.some((entry: string): boolean =>
        entry.includes("skinProfile.encode archive size mismatch"),
      ),
    );
  });

  test("detects zero-worker payloads, worker count mismatches, bake mismatches, and per-worker sum drift", (): void => {
    const baseConstruction: IHumanConstructionProfile =
      buildCompleteConstructionProfile();
    const baseRealization: AutoMovieCoreConstruction.IRealizationProfile =
      AutoMovieCoreConstruction.createRealizationProfile();
    AutoMovieCoreConstruction.realize(syntheticCylinderConstruction(), {
      chord: 0.005,
      profile: baseRealization,
    });
    const skinSample: {
      readonly subStages: readonly IHumanSkinSubStageProfile[];
      readonly archiveBytes: number;
    } = buildCompleteSkinProfile();

    const zeroWorker: Record<string, unknown> = {
      ...buildCompleteWorkerProfile(1),
      workerCount: 0,
      perWorker: [],
    };
    const zeroDiag: IHumanPreparationProfileDiagnostics =
      inspectHumanPreparationProfiles(
        baseConstruction,
        baseRealization,
        { subStages: skinSample.subStages },
        skinSample.archiveBytes,
        zeroWorker,
        1,
      );
    assert.equal(zeroDiag.complete, false);
    assert.ok(
      zeroDiag.missing.some((entry: string): boolean =>
        entry.includes("workerProfile.workerCount: expected positive integer"),
      ),
    );
    assert.ok(
      zeroDiag.missing.some((entry: string): boolean =>
        entry.includes("workerProfile.perWorker: expected at least one"),
      ),
    );

    const brokenWorker: Record<string, unknown> = JSON.parse(
      JSON.stringify(buildCompleteWorkerProfile(2)),
    ) as Record<string, unknown>;
    (brokenWorker.clearBake as Record<string, unknown>).calls = 2;
    const sampleWaves: Record<string, unknown> =
      brokenWorker.sampleWaves as Record<string, unknown>;
    sampleWaves.minWaveRequests = 6;
    sampleWaves.maxWaveRequests = 4;
    const perWorker: Record<string, unknown>[] =
      brokenWorker.perWorker as Record<string, unknown>[];
    perWorker.push({
      workerId: 1,
      fitTasks: 1,
      sampleRequests: 2,
      distinctJobs: [-1],
      transferableBuffers: 2,
    });

    const brokenDiag: IHumanPreparationProfileDiagnostics =
      inspectHumanPreparationProfiles(
        baseConstruction,
        baseRealization,
        { subStages: skinSample.subStages },
        skinSample.archiveBytes,
        brokenWorker,
        1,
      );
    assert.equal(brokenDiag.complete, false);
    assert.ok(
      brokenDiag.missing.some((entry: string): boolean =>
        entry.includes("workerProfile.workerCount (2) !== expected (1)"),
      ),
    );
    assert.ok(
      brokenDiag.missing.some((entry: string): boolean =>
        entry.includes("workerProfile.clearBake.calls (2) !== initBake.calls (1)"),
      ),
    );
    assert.ok(
      brokenDiag.missing.some((entry: string): boolean =>
        entry.includes(
          "workerProfile.sampleWaves.minWaveRequests (6) exceeded maxWaveRequests (4)",
        ),
      ),
    );
    assert.ok(
      brokenDiag.missing.some((entry: string): boolean =>
        entry.includes("workerProfile.perWorker[1].distinctJobs[0]"),
      ),
    );
    assert.ok(
      brokenDiag.missing.some((entry: string): boolean =>
        entry.includes("workerProfile.perWorker fitTasks sum (7) !== fitRegions.items (6)"),
      ),
    );
    assert.ok(
      brokenDiag.missing.some((entry: string): boolean =>
        entry.includes(
          "workerProfile.perWorker sampleRequests sum (12) !== sampleWaves.items (10)",
        ),
      ),
    );
  });
});
