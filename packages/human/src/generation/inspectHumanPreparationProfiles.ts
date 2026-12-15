import type { IHumanPreparationProfileDiagnostics } from "./IHumanPreparationProfileDiagnostics";

const EXPECTED_CONSTRUCTION_STAGES: readonly string[] = [
  "assemble",
  "constructionFrom",
  "eyePieces",
  "mouthPieces",
];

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
 * Inspect captured `construction.profile` and `realization.profile` records for
 * missing payloads, omitted stages, or dropped counter keys so silent
 * telemetry loss is surfaced immediately in diagnostic output (#5146).
 */
export function inspectHumanPreparationProfiles(
  constructionProfile: unknown,
  realizationProfile: unknown,
): IHumanPreparationProfileDiagnostics {
  const missing: string[] = [];
  const constructionPresent: boolean = isPlainRecord(constructionProfile);
  const realizationPresent: boolean = isPlainRecord(realizationProfile);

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

  return {
    constructionPresent,
    realizationPresent,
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
    },
  };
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
