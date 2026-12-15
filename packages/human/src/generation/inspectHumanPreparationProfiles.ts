import type { IHumanPreparationProfileDiagnostics } from "./IHumanPreparationProfileDiagnostics";

const EXPECTED_CONSTRUCTION_STAGES: readonly string[] = [
  "assemble",
  "constructionFrom",
  "eyePieces",
  "mouthPieces",
];

const EXPECTED_SKIN_STAGES: readonly string[] = [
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

const EXPECTED_ENCODE_SUB_STAGES: readonly string[] = [
  "planAndJson",
  "writeTensors",
  "digest",
];

const ARCHIVE_PREFIX_BYTES: number = 8;

const ARCHIVE_TRAILER_BYTES: number = 32;

const CONSTRUCTION_COUNTERS: readonly string[] = [
  "resolverReads",
  "resolverHits",
  "uniqueResolvers",
  "viewLoftsBuilt",
  "viewLoftsCached",
  "rootRegisterCalls",
  "rootRegisterCacheHits",
  "digitNailsBuilt",
  "digitNailsCacheHits",
  "eyeGlobesReflected",
];

const CONSTRUCTION_FAMILY_NUMERIC_FIELDS: readonly string[] = [
  "sweptMs",
  "domedMs",
  "foldedMs",
  "partMs",
  "stationsIn",
  "stationsSwept",
  "stationsDomed",
  "stationsOut",
  "loftsBuilt",
];

const CONSTRUCTION_FAMILY_BOOLEAN_FIELDS: readonly string[] = [
  "reusedProbePart",
  "reusedProbeLoft",
  "skippedTurnScan",
];

const REALIZATION_FAMILY_COUNTERS: readonly string[] = [
  "loftsCreated",
  "loftsReused",
  "stationsIn",
  "stationsOut",
  "phasesIn",
  "phasesOut",
  "cycles",
  "verticesAdded",
  "trianglesEmitted",
  "seedCalls",
  "traceCalls",
  "railExplainCalls",
  "railExplainCacheHits",
  "ribbonCalls",
  "normalCheckRailCalls",
  "normalCheckRibbonCalls",
  "clampSteps",
];

const REALIZATION_COUNTERS: readonly string[] = [
  "faces",
  "loftsCreated",
  "loftsReused",
  "merges",
  "diffs",
  "trims",
  "ports",
  "contactPorts",
  "splits",
  "continuations",
  "profiles",
  "seedCalls",
  "traceCalls",
  "railExplainCalls",
  "railExplainCacheHits",
  "ribbonCalls",
  "normalCheckCalls",
  "normalCheckRailCalls",
  "normalCheckRibbonCalls",
  "clampSteps",
  "mergeReverseChecks",
  "mergeReverseRetries",
  "gridFacesResampled",
  "meshFacesDrawn",
  "meshPlanTriangulateCalls",
  "fairRegions",
  "fairVerticesMoved",
  "verticesTotal",
  "trianglesTotal",
];

/**
 * Inspect captured `construction.profile`, `realization.profile`, and
 * `skin.profile` records for missing payloads, omitted stages, dropped counter
 * keys, or archive-encode byte mismatches so silent telemetry loss is surfaced
 * immediately in diagnostic output (#5146, #5148, #5151).
 */
export function inspectHumanPreparationProfiles(
  constructionProfile: unknown,
  realizationProfile: unknown,
  skinProfile: unknown,
  expectedArchiveBytes?: number | null,
): IHumanPreparationProfileDiagnostics {
  const missing: string[] = [];
  const constructionPresent: boolean = isPlainRecord(constructionProfile);
  const realizationPresent: boolean = isPlainRecord(realizationProfile);
  const skinPresent: boolean = isPlainRecord(skinProfile);

  let constructionStages: number = 0;
  let constructionPhases: number = 0;
  let constructionFamilies: number = 0;
  let constructionPieces: number = 0;

  if (!constructionPresent) {
    missing.push("constructionProfile: missing payload from parity-w0");
  } else {
    const construction: Record<string, unknown> =
      constructionProfile as Record<string, unknown>;
    constructionStages = checkConstructionStages(construction.stages, missing);
    constructionPhases = checkPhaseMap(
      construction.phases,
      "constructionProfile.phases",
      missing,
    );
    constructionFamilies = checkConstructionFamilies(
      construction.families,
      missing,
    );
    constructionPieces = checkConstructionPieces(construction.pieces, missing);
    for (const key of CONSTRUCTION_COUNTERS) {
      if (!isNonNegativeInteger(construction[key]))
        missing.push(
          `constructionProfile.${key}: expected finite non-negative integer`,
        );
    }
    if (
      isNonNegativeInteger(construction.resolverReads) &&
      isNonNegativeInteger(construction.resolverHits) &&
      construction.resolverHits > construction.resolverReads
    ) {
      missing.push(
        `constructionProfile.resolverHits (${construction.resolverHits}) exceeded resolverReads (${construction.resolverReads})`,
      );
    }
  }

  let realizationTotalMs: number | null = null;
  let realizationPhases: number = 0;
  let realizationFamilies: number = 0;
  let realizationFaces: number | null = null;
  let realizationVertices: number | null = null;
  let realizationTriangles: number | null = null;

  if (!realizationPresent) {
    missing.push("realizationProfile: missing payload from parity-w0");
  } else {
    const realization: Record<string, unknown> = realizationProfile as Record<
      string,
      unknown
    >;
    if (isNonNegativeNumber(realization.totalMs)) {
      realizationTotalMs = realization.totalMs;
    } else {
      missing.push(
        "realizationProfile.totalMs: expected finite non-negative number",
      );
    }
    realizationPhases = checkPhaseMap(
      realization.phases,
      "realizationProfile.phases",
      missing,
    );
    realizationFamilies = checkRealizationFamilies(
      realization.families,
      missing,
    );
    if (!isPlainRecord(realization.counters)) {
      missing.push("realizationProfile.counters: expected object");
    } else {
      const counters: Record<string, unknown> = realization.counters;
      for (const key of REALIZATION_COUNTERS) {
        if (!isNonNegativeInteger(counters[key]))
          missing.push(
            `realizationProfile.counters.${key}: expected finite non-negative integer`,
          );
      }
      if (isNonNegativeInteger(counters.faces)) {
        realizationFaces = counters.faces;
        if (counters.faces === 0)
          missing.push("realizationProfile.counters.faces: expected > 0");
      }
      if (
        isNonNegativeInteger(counters.meshFacesDrawn) &&
        counters.meshFacesDrawn === 0
      ) {
        missing.push(
          "realizationProfile.counters.meshFacesDrawn: expected > 0",
        );
      }
      if (isNonNegativeInteger(counters.verticesTotal)) {
        realizationVertices = counters.verticesTotal;
        if (counters.verticesTotal === 0)
          missing.push(
            "realizationProfile.counters.verticesTotal: expected > 0",
          );
      }
      if (isNonNegativeInteger(counters.trianglesTotal)) {
        realizationTriangles = counters.trianglesTotal;
        if (counters.trianglesTotal === 0)
          missing.push(
            "realizationProfile.counters.trianglesTotal: expected > 0",
          );
      }
    }
  }

  let skinSubStages: number = 0;
  let skinStages: number = 0;
  let skinEncodeSubStages: number = 0;
  let skinEncodeHashedBytes: number | null = null;

  if (!skinPresent) {
    missing.push("skinProfile: missing payload from parity-w0");
  } else {
    const skin: Record<string, unknown> = skinProfile as Record<
      string,
      unknown
    >;
    const skinCheck: ISkinProfileCheck = checkSkinSubStages(
      skin.subStages,
      expectedArchiveBytes,
      missing,
    );
    skinSubStages = skinCheck.subStages;
    skinStages = skinCheck.stages;
    skinEncodeSubStages = skinCheck.encodeSubStages;
    skinEncodeHashedBytes = skinCheck.encodeHashedBytes;
  }

  return {
    constructionPresent,
    realizationPresent,
    skinPresent,
    complete: missing.length === 0,
    missing,
    summary: {
      constructionStages,
      constructionPhases,
      constructionFamilies,
      constructionPieces,
      realizationTotalMs,
      realizationPhases,
      realizationFamilies,
      realizationFaces,
      realizationVertices,
      realizationTriangles,
      skinSubStages,
      skinStages,
      skinEncodeSubStages,
      skinEncodeHashedBytes,
    },
  };
}

interface ISkinProfileCheck {
  readonly subStages: number;
  readonly stages: number;
  readonly encodeSubStages: number;
  readonly encodeHashedBytes: number | null;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonNegativeNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isNonNegativeInteger(value: unknown): value is number {
  return isNonNegativeNumber(value) && Number.isInteger(value);
}

function isPositiveInteger(value: unknown): value is number {
  return isNonNegativeInteger(value) && value > 0;
}

function checkPhaseMap(
  value: unknown,
  pathPrefix: string,
  missing: string[],
): number {
  if (!isPlainRecord(value)) {
    missing.push(`${pathPrefix}: expected object`);
    return 0;
  }
  const entries: [string, unknown][] = Object.entries(value);
  if (entries.length === 0) {
    missing.push(`${pathPrefix}: expected at least one phase entry`);
    return 0;
  }
  for (const [phase, entry] of entries) {
    if (!isPlainRecord(entry)) {
      missing.push(`${pathPrefix}.${phase}: expected object`);
      continue;
    }
    if (!isNonNegativeNumber(entry.exclusiveMs))
      missing.push(
        `${pathPrefix}.${phase}.exclusiveMs: expected finite non-negative number`,
      );
    if (!isPositiveInteger(entry.calls))
      missing.push(`${pathPrefix}.${phase}.calls: expected positive integer`);
  }
  return entries.length;
}

function checkConstructionStages(value: unknown, missing: string[]): number {
  if (!Array.isArray(value)) {
    missing.push("constructionProfile.stages: expected array");
    return 0;
  }
  if (value.length === 0) {
    missing.push("constructionProfile.stages: expected at least one stage");
    return 0;
  }
  const seen: Set<string> = new Set<string>();
  for (let i: number = 0; i < value.length; ++i) {
    const entry: unknown = value[i];
    if (!isPlainRecord(entry)) {
      missing.push(`constructionProfile.stages[${i}]: expected object`);
      continue;
    }
    if (typeof entry.stage !== "string" || entry.stage.length === 0) {
      missing.push(
        `constructionProfile.stages[${i}].stage: expected non-empty string`,
      );
    } else {
      seen.add(entry.stage);
    }
    if (!isNonNegativeNumber(entry.milliseconds))
      missing.push(
        `constructionProfile.stages[${i}].milliseconds: expected finite non-negative number`,
      );
  }
  for (const stage of EXPECTED_CONSTRUCTION_STAGES) {
    if (!seen.has(stage))
      missing.push(`constructionProfile.stages: missing "${stage}" stage`);
  }
  return value.length;
}

function checkConstructionFamilies(value: unknown, missing: string[]): number {
  if (!Array.isArray(value)) {
    missing.push("constructionProfile.families: expected array");
    return 0;
  }
  if (value.length === 0) {
    missing.push("constructionProfile.families: expected at least one family");
    return 0;
  }
  let detailedFamilies: number = 0;
  for (let i: number = 0; i < value.length; ++i) {
    const entry: unknown = value[i];
    if (!isPlainRecord(entry)) {
      missing.push(`constructionProfile.families[${i}]: expected object`);
      continue;
    }
    if (typeof entry.family !== "string" || entry.family.length === 0)
      missing.push(
        `constructionProfile.families[${i}].family: expected non-empty string`,
      );
    if (!isNonNegativeNumber(entry.milliseconds))
      missing.push(
        `constructionProfile.families[${i}].milliseconds: expected finite non-negative number`,
      );
    const hasDetailedNumeric: boolean = CONSTRUCTION_FAMILY_NUMERIC_FIELDS.every(
      (field: string): boolean => isNonNegativeNumber(entry[field]),
    );
    const hasDetailedBooleans: boolean =
      CONSTRUCTION_FAMILY_BOOLEAN_FIELDS.every(
        (field: string): boolean => typeof entry[field] === "boolean",
      );
    if (hasDetailedNumeric && hasDetailedBooleans) ++detailedFamilies;
  }
  if (detailedFamilies === 0)
    missing.push(
      "constructionProfile.families: no entry carried per-family leaf breakdown counters",
    );
  return value.length;
}

function checkConstructionPieces(value: unknown, missing: string[]): number {
  if (!Array.isArray(value)) {
    missing.push("constructionProfile.pieces: expected array");
    return 0;
  }
  if (value.length === 0) {
    missing.push("constructionProfile.pieces: expected at least one piece");
    return 0;
  }
  for (let i: number = 0; i < value.length; ++i) {
    const entry: unknown = value[i];
    if (!isPlainRecord(entry)) {
      missing.push(`constructionProfile.pieces[${i}]: expected object`);
      continue;
    }
    if (typeof entry.owner !== "string" || entry.owner.length === 0)
      missing.push(
        `constructionProfile.pieces[${i}].owner: expected non-empty string`,
      );
    if (!isNonNegativeInteger(entry.vertices))
      missing.push(
        `constructionProfile.pieces[${i}].vertices: expected finite non-negative integer`,
      );
    if (!isNonNegativeInteger(entry.triangles))
      missing.push(
        `constructionProfile.pieces[${i}].triangles: expected finite non-negative integer`,
      );
  }
  return value.length;
}

function checkRealizationFamilies(value: unknown, missing: string[]): number {
  if (!isPlainRecord(value)) {
    missing.push("realizationProfile.families: expected object");
    return 0;
  }
  const entries: [string, unknown][] = Object.entries(value);
  if (entries.length === 0) {
    missing.push(
      "realizationProfile.families: expected at least one family entry",
    );
    return 0;
  }
  for (const [name, entry] of entries) {
    if (!isPlainRecord(entry)) {
      missing.push(`realizationProfile.families.${name}: expected object`);
      continue;
    }
    if (typeof entry.family !== "string" || entry.family.length === 0)
      missing.push(
        `realizationProfile.families.${name}.family: expected non-empty string`,
      );
    if (typeof entry.kind !== "string" || entry.kind.length === 0)
      missing.push(
        `realizationProfile.families.${name}.kind: expected non-empty string`,
      );
    if (!isNonNegativeNumber(entry.exclusiveMs))
      missing.push(
        `realizationProfile.families.${name}.exclusiveMs: expected finite non-negative number`,
      );
    if (!isPlainRecord(entry.phases)) {
      missing.push(
        `realizationProfile.families.${name}.phases: expected object`,
      );
    } else {
      for (const [phase, timing] of Object.entries(entry.phases)) {
        if (!isPlainRecord(timing)) {
          missing.push(
            `realizationProfile.families.${name}.phases.${phase}: expected object`,
          );
          continue;
        }
        if (!isNonNegativeNumber(timing.exclusiveMs))
          missing.push(
            `realizationProfile.families.${name}.phases.${phase}.exclusiveMs: expected finite non-negative number`,
          );
        if (!isPositiveInteger(timing.calls))
          missing.push(
            `realizationProfile.families.${name}.phases.${phase}.calls: expected positive integer`,
          );
      }
    }
    for (const key of REALIZATION_FAMILY_COUNTERS) {
      if (!isNonNegativeInteger(entry[key]))
        missing.push(
          `realizationProfile.families.${name}.${key}: expected finite non-negative integer`,
        );
    }
  }
  return entries.length;
}

function checkSkinSubStages(
  value: unknown,
  expectedArchiveBytes: number | null | undefined,
  missing: string[],
): ISkinProfileCheck {
  if (!Array.isArray(value)) {
    missing.push("skinProfile.subStages: expected array");
    return {
      subStages: 0,
      stages: 0,
      encodeSubStages: 0,
      encodeHashedBytes: null,
    };
  }
  if (value.length === 0) {
    missing.push("skinProfile.subStages: expected at least one sub-stage");
    return {
      subStages: 0,
      stages: 0,
      encodeSubStages: 0,
      encodeHashedBytes: null,
    };
  }

  const seenStages: Set<string> = new Set<string>();
  const encodeRecords: Map<string, Record<string, unknown>> = new Map<
    string,
    Record<string, unknown>
  >();

  for (let i: number = 0; i < value.length; ++i) {
    const entry: unknown = value[i];
    if (!isPlainRecord(entry)) {
      missing.push(`skinProfile.subStages[${i}]: expected object`);
      continue;
    }
    const stage: unknown = entry.stage;
    const subStage: unknown = entry.subStage;
    if (typeof stage !== "string" || stage.length === 0) {
      missing.push(
        `skinProfile.subStages[${i}].stage: expected non-empty string`,
      );
    } else {
      seenStages.add(stage);
    }
    if (typeof subStage !== "string" || subStage.length === 0) {
      missing.push(
        `skinProfile.subStages[${i}].subStage: expected non-empty string`,
      );
    }
    if (!isNonNegativeNumber(entry.milliseconds)) {
      missing.push(
        `skinProfile.subStages[${i}].milliseconds: expected finite non-negative number`,
      );
    }
    if (entry.counts !== undefined) {
      if (!isPlainRecord(entry.counts)) {
        missing.push(`skinProfile.subStages[${i}].counts: expected object`);
      } else {
        for (const [key, count] of Object.entries(entry.counts)) {
          if (!isNonNegativeNumber(count))
            missing.push(
              `skinProfile.subStages[${i}].counts.${key}: expected finite non-negative number`,
            );
        }
      }
    }
    if (stage === "encode" && typeof subStage === "string" && subStage.length > 0)
      encodeRecords.set(subStage, entry);
  }

  for (const stage of EXPECTED_SKIN_STAGES) {
    if (!seenStages.has(stage))
      missing.push(`skinProfile.subStages: missing "${stage}" stage`);
  }
  for (const subStage of EXPECTED_ENCODE_SUB_STAGES) {
    if (!encodeRecords.has(subStage))
      missing.push(
        `skinProfile.subStages: missing archive "encode.${subStage}" sub-stage`,
      );
  }

  const planCounts: Record<string, unknown> | null = readSubStageCounts(
    encodeRecords.get("planAndJson"),
  );
  const writeCounts: Record<string, unknown> | null = readSubStageCounts(
    encodeRecords.get("writeTensors"),
  );
  const digestCounts: Record<string, unknown> | null = readSubStageCounts(
    encodeRecords.get("digest"),
  );

  let planTensors: number | null = null;
  let planHeaderBytes: number | null = null;
  let planPayloadBytes: number | null = null;
  if (encodeRecords.has("planAndJson")) {
    if (planCounts === null) {
      missing.push("skinProfile.encode.planAndJson.counts: expected object");
    } else {
      if (isPositiveInteger(planCounts.tensors)) planTensors = planCounts.tensors;
      else
        missing.push(
          "skinProfile.encode.planAndJson.counts.tensors: expected positive integer",
        );
      if (isPositiveInteger(planCounts.headerBytes))
        planHeaderBytes = planCounts.headerBytes;
      else
        missing.push(
          "skinProfile.encode.planAndJson.counts.headerBytes: expected positive integer",
        );
      if (isNonNegativeInteger(planCounts.payloadBytes))
        planPayloadBytes = planCounts.payloadBytes;
      else
        missing.push(
          "skinProfile.encode.planAndJson.counts.payloadBytes: expected finite non-negative integer",
        );
    }
  }

  let writeTensors: number | null = null;
  let writePayloadBytes: number | null = null;
  if (encodeRecords.has("writeTensors")) {
    if (writeCounts === null) {
      missing.push("skinProfile.encode.writeTensors.counts: expected object");
    } else {
      if (isPositiveInteger(writeCounts.tensors))
        writeTensors = writeCounts.tensors;
      else
        missing.push(
          "skinProfile.encode.writeTensors.counts.tensors: expected positive integer",
        );
      if (isNonNegativeInteger(writeCounts.payloadBytes))
        writePayloadBytes = writeCounts.payloadBytes;
      else
        missing.push(
          "skinProfile.encode.writeTensors.counts.payloadBytes: expected finite non-negative integer",
        );
      if (!isPositiveInteger(writeCounts.totalElements))
        missing.push(
          "skinProfile.encode.writeTensors.counts.totalElements: expected positive integer",
        );
    }
  }

  let encodeHashedBytes: number | null = null;
  if (encodeRecords.has("digest")) {
    if (digestCounts === null) {
      missing.push("skinProfile.encode.digest.counts: expected object");
    } else {
      if (isPositiveInteger(digestCounts.hashedBytes))
        encodeHashedBytes = digestCounts.hashedBytes;
      else
        missing.push(
          "skinProfile.encode.digest.counts.hashedBytes: expected positive integer",
        );
      if (!isPositiveInteger(digestCounts.sha256Blocks))
        missing.push(
          "skinProfile.encode.digest.counts.sha256Blocks: expected positive integer",
        );
    }
  }

  if (
    planTensors !== null &&
    writeTensors !== null &&
    planTensors !== writeTensors
  ) {
    missing.push(
      `skinProfile.encode tensor count mismatch: planAndJson (${planTensors}) !== writeTensors (${writeTensors})`,
    );
  }
  if (
    planPayloadBytes !== null &&
    writePayloadBytes !== null &&
    planPayloadBytes !== writePayloadBytes
  ) {
    missing.push(
      `skinProfile.encode payloadBytes mismatch: planAndJson (${planPayloadBytes}) !== writeTensors (${writePayloadBytes})`,
    );
  }
  if (
    planHeaderBytes !== null &&
    planPayloadBytes !== null &&
    encodeHashedBytes !== null &&
    ARCHIVE_PREFIX_BYTES + planHeaderBytes + planPayloadBytes !==
      encodeHashedBytes
  ) {
    missing.push(
      `skinProfile.encode hashedBytes (${encodeHashedBytes}) !== ${ARCHIVE_PREFIX_BYTES} + headerBytes (${planHeaderBytes}) + payloadBytes (${planPayloadBytes})`,
    );
  }
  if (
    expectedArchiveBytes !== undefined &&
    expectedArchiveBytes !== null &&
    isPositiveInteger(expectedArchiveBytes) &&
    encodeHashedBytes !== null &&
    encodeHashedBytes + ARCHIVE_TRAILER_BYTES !== expectedArchiveBytes
  ) {
    missing.push(
      `skinProfile.encode archive size mismatch: hashedBytes (${encodeHashedBytes}) + ${ARCHIVE_TRAILER_BYTES} !== archive bytes (${expectedArchiveBytes})`,
    );
  }

  return {
    subStages: value.length,
    stages: seenStages.size,
    encodeSubStages: encodeRecords.size,
    encodeHashedBytes,
  };
}

function readSubStageCounts(
  entry: Record<string, unknown> | undefined,
): Record<string, unknown> | null {
  if (entry === undefined) return null;
  return isPlainRecord(entry.counts) ? entry.counts : null;
}
