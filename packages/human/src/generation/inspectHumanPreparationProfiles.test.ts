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

import type { IHumanConstructionProfile } from "./IHumanConstructionProfile";
import type { IHumanPreparationProfileDiagnostics } from "./IHumanPreparationProfileDiagnostics";
import { createHumanConstructionPhaseTimer } from "./createHumanConstructionPhaseTimer";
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
    clock += 2;
  });
  timer.measure("leaf.part", (): void => {
    clock += 3;
  });
  profile.stages.push(
    { stage: "assemble", milliseconds: 1 },
    { stage: "constructionFrom", milliseconds: 5 },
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
  });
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

describe("inspectHumanPreparationProfiles", (): void => {
  test("propagates every construction and core realization counter end-to-end without changing realized mesh", (): void => {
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
    const wireStages: readonly Record<string, unknown>[] = JSON.parse(
      JSON.stringify([
        { phase: "construction", elapsedMs: 5 },
        { phase: "realization", elapsedMs: 12 },
        { phase: "construction.profile", profile: constructionProfile },
        { phase: "realization.profile", profile: realizationProfile },
        { phase: "encode", elapsedMs: 15 },
      ]),
    ) as readonly Record<string, unknown>[];

    const extracted: ReturnType<typeof extractHumanPreparationProfiles> =
      extractHumanPreparationProfiles(wireStages);
    const diagnostics: IHumanPreparationProfileDiagnostics =
      inspectHumanPreparationProfiles(
        extracted.constructionProfile,
        extracted.realizationProfile,
      );

    assert.equal(diagnostics.constructionPresent, true);
    assert.equal(diagnostics.realizationPresent, true);
    assert.equal(diagnostics.complete, true);
    assert.equal(diagnostics.missing.length, 0);
    assert.equal(diagnostics.summary.constructionStages, 4);
    assert.equal(diagnostics.summary.constructionPhases, 2);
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
    assert.ok(diagnostics.summary.realizationPhases > 0);
    assert.ok(diagnostics.summary.realizationFamilies > 0);
    const extractedRealization: AutoMovieCoreConstruction.IRealizationProfile =
      extracted.realizationProfile as unknown as AutoMovieCoreConstruction.IRealizationProfile;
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

  test("detects missing profile payloads cleanly", (): void => {
    const diagnostics: IHumanPreparationProfileDiagnostics =
      inspectHumanPreparationProfiles(null, null);

    assert.equal(diagnostics.constructionPresent, false);
    assert.equal(diagnostics.realizationPresent, false);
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
  });

  test("detects omitted construction stages, missing leaf breakdown fields, and invalid counters", (): void => {
    const realizationProfile: AutoMovieCoreConstruction.IRealizationProfile =
      AutoMovieCoreConstruction.createRealizationProfile();
    AutoMovieCoreConstruction.realize(syntheticCylinderConstruction(), {
      chord: 0.005,
      profile: realizationProfile,
    });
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
      inspectHumanPreparationProfiles(brokenConstruction, realizationProfile);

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

    const counterKeys: readonly string[] = Object.keys(baseRealization.counters);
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
        inspectHumanPreparationProfiles(baseConstruction, mutated);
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
      inspectHumanPreparationProfiles(baseConstruction, zeroMesh);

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
});
