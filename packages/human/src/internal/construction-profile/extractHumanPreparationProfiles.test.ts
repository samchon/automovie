import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { extractHumanPreparationProfiles } from "./extractHumanPreparationProfiles";

describe("extractHumanPreparationProfiles", (): void => {
  test("extracts construction, realization, skin, and worker profile payloads while preserving normal timing stages", (): void => {
    const constructionPayload: Record<string, unknown> = {
      stages: [{ stage: "assemble", milliseconds: 1.5 }],
      viewLoftsBuilt: 4,
    };
    const realizationPayload: Record<string, unknown> = {
      totalMs: 12.25,
      counters: { faces: 3, verticesTotal: 40, trianglesTotal: 72 },
    };
    const skinPayload: Record<string, unknown> = {
      subStages: [
        {
          stage: "weights",
          subStage: "kernelSetup",
          milliseconds: 0.4,
          counts: { owners: 2 },
        },
        {
          stage: "encode",
          subStage: "digest",
          milliseconds: 1.1,
          counts: { hashedBytes: 128, sha256Blocks: 2 },
        },
      ],
    };
    const workerPayload: Record<string, unknown> = {
      workerCount: 1,
      deferReady: true,
      spawnMs: 2.0,
      readyWaitMs: 1.5,
      sharedPackMs: 0.3,
      closeMs: 0.8,
      truncated: false,
    };
    const stages: readonly Record<string, unknown>[] = [
      { phase: "construction", elapsedMs: 1.0 },
      { phase: "realization", elapsedMs: 15.0 },
      { phase: "pieces", elapsedMs: 25.0 },
      { phase: "construction.profile", profile: constructionPayload },
      { phase: "realization.profile", profile: realizationPayload },
      { phase: "prepare", elapsedMs: 26.0 },
      { phase: "encode", elapsedMs: 30.0 },
      { phase: "skin.profile", profile: skinPayload },
      { phase: "worker.profile", profile: workerPayload },
    ];

    const extracted: ReturnType<typeof extractHumanPreparationProfiles> =
      extractHumanPreparationProfiles(stages);

    assert.deepEqual(extracted.constructionProfile, constructionPayload);
    assert.deepEqual(extracted.realizationProfile, realizationPayload);
    assert.deepEqual(extracted.skinProfile, skinPayload);
    assert.deepEqual(extracted.workerProfile, workerPayload);
    assert.deepEqual(
      extracted.stages.map(
        (entry: Record<string, unknown>): unknown => entry.phase,
      ),
      ["construction", "realization", "pieces", "prepare", "encode"],
    );
  });

  test("returns null for absent or non-object profile payloads without leaking profile lines into stages", (): void => {
    const stages: readonly Record<string, unknown>[] = [
      { phase: "construction", elapsedMs: 1.0 },
      { phase: "construction.profile", profile: null },
      { phase: "realization.profile", profile: ["not", "a", "record"] },
      { phase: "skin.profile", profile: "malformed" },
      { phase: "worker.profile", profile: 42 },
      { phase: "encode", elapsedMs: 5.0 },
    ];

    const extracted: ReturnType<typeof extractHumanPreparationProfiles> =
      extractHumanPreparationProfiles(stages);

    assert.equal(extracted.constructionProfile, null);
    assert.equal(extracted.realizationProfile, null);
    assert.equal(extracted.skinProfile, null);
    assert.equal(extracted.workerProfile, null);
    assert.deepEqual(
      extracted.stages.map(
        (entry: Record<string, unknown>): unknown => entry.phase,
      ),
      ["construction", "encode"],
    );
  });
});
