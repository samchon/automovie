import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";

import { TrialExhausted } from "../job/TrialExhausted";
import type { IAnswer } from "./IAnswer";
import type { IArchiveRow } from "./IArchiveRow";
import type { IInputEdge } from "./IInputEdge";
import type { IPlace } from "./IPlace";
import type { IQuery } from "./IQuery";
import type { IRequest } from "./IRequest";
import { archiveKey } from "./archiveKey";
import { everyDense } from "./everyDense";
import { inputHolds } from "./inputHolds";
import { reserveCopy } from "./reserveCopy";

/**
 * Take the answer of an earlier process in place of a run, if everything that it read
 * there is equal here. Only then is it decoded.
 * A missing bucket returns undefined. A rejected bucket returns null so a
 * subsequent computation can count its fallback after checking shared work.
 *
 * What was computed on the way is not known, so an edit of anything that it read computes
 * the whole anew.
 *
 * @reference [Shake](https://github.com/snowleopard/build): an answer is used again when
 *   every input that was recorded for it has the same content (`constructCT`).
 */
export function restoreAnswer(
  request: IRequest,
  query: IQuery,
  version: string,
  place: IPlace,
): {
  readonly answer: IAnswer;
  readonly edges: readonly IInputEdge[];
  readonly restoredDependency?: string;
} | null | undefined {
  const archive = request.store.archive;
  if (!archive) return undefined;
  const trial = request.store.activeTrial;
  trial?.debit("dependencies");
  const key = archiveKey(query.name, version);
  const bucket = archive.lookup ? archive.lookup(key) : archive.saved.get(key);
  if (!bucket?.length) return undefined;
  // Opaque products have no portable representation, even when a stored
  // row claims a matching query name and version.
  if (query.opaque) {
    request.store.archive?.refused.push(`Refused stored rows for opaque query "${query.name}".`);
    bucket.length = 0;
    return null;
  }
  request.digests ??= new WeakMap();
  if (archive.checked?.stamp !== place.forest.stamp)
    archive.checked = { stamp: place.forest.stamp, results: new Map() };
  const { results } = archive.checked;
  for (let i: number = 0; i < bucket.length; ++i) {
    trial?.debit("attempts");
    const row: IArchiveRow = bucket[i]!;
    if (!row.reads.every((read) => {
      trial?.debit("dependencies");
      const prior: boolean | undefined = results.get(read);
      if (prior !== undefined) return prior;
      const valid: boolean = inputHolds(place.forest, read, request, true, trial);
      results.set(read, valid);
      return valid;
    }))
      continue;
    let decoded: unknown;
    try {
      trial?.dispatch("verifications");
      trial?.debit("traversed", row.answer.byteLength);
      trial?.checkpoint?.("decoding a stored answer");
      decoded = AutoMovieGeometryPlainContentOperations.decodePlainContent(
        row.answer, trial ? (bytes) => reserveCopy(request.store, bytes) : undefined,
      );
    } catch (error) {
      if (error instanceof TrialExhausted) throw error;
      request.store.archive?.refused.push(
        `Refused stored answer row "${query.name}" (${row.answer.byteLength} bytes): ${String(error)}.`,
      );
      bucket.splice(i, 1);
      --i;
      continue;
    }
    if (!isArchiveAnswer(decoded)) {
      request.store.archive?.refused.push(
        `Refused stored answer row "${query.name}" (${row.answer.byteLength} bytes): malformed answer payload.`,
      );
      bucket.splice(i, 1);
      --i;
      continue;
    }
    request.store.archive?.validated.add(row);
    trial?.debit("dependencies", row.reads.length);
    return {
      answer: decoded,
      ...(row.dependency && { restoredDependency: row.dependency }),
      edges: row.reads.map(
        (read): IInputEdge => ({
          ...read,
          type: "input",
          inner: [],
          field: undefined,
        }),
      ),
    };
  }
  return null;
}

function isArchiveAnswer(value: unknown): value is IAnswer {
  if (value === null || typeof value !== "object" || Array.isArray(value))
    return false;
  const answer = value as Readonly<Record<string, unknown>>;
  if (typeof answer.success !== "boolean" || !("value" in answer)) return false;
  if (answer.success) {
    if ("errors" in answer && answer.errors !== undefined) return false;
  } else {
    if (
      !Array.isArray(answer.errors) ||
      answer.errors.length === 0 ||
      !everyDense(answer.errors, isArchiveErrorFinding)
    )
      return false;
  }
  if (
    answer.warnings !== undefined &&
    (!Array.isArray(answer.warnings) ||
      !everyDense(answer.warnings, isArchiveWarningFinding))
  )
    return false;
  return true;
}

function isArchiveErrorFinding(value: unknown): boolean {
  return isArchiveFinding(value, "error");
}

function isArchiveWarningFinding(value: unknown): boolean {
  return isArchiveFinding(value, "warning");
}

function isSegment(value: unknown): boolean {
  return typeof value === "string" || typeof value === "number";
}

function isHop(value: unknown): boolean {
  if (value === null || typeof value !== "object" || Array.isArray(value))
    return false;
  const hop = value as Readonly<Record<string, unknown>>;
  return (
    Array.isArray(hop.segments) &&
    everyDense(hop.segments, isSegment) &&
    (hop.sourcePath === undefined || (Array.isArray(hop.sourcePath) && everyDense(hop.sourcePath, isSegment))) &&
    (hop.iteration === undefined || isArchiveIteration(hop.iteration))
  );
}

function isArchiveIteration(value: unknown): boolean {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function isArchiveFinding(
  value: unknown,
  expectedSeverity?: "error" | "warning",
): boolean {
  const pending: unknown[] = [value];
  while (pending.length) {
    const next: unknown = pending.pop();
    if (!validFinding(next, expectedSeverity)) return false;
    expectedSeverity = undefined;
    if (next.causes === undefined) continue;
    if (!Array.isArray(next.causes)) return false;
    for (let i: number = 0; i < next.causes.length; ++i) {
      if (!Object.hasOwn(next.causes, i)) return false;
      pending.push(next.causes[i]);
    }
  }
  return true;
}

function validFinding(
  value: unknown,
  expectedSeverity: "error" | "warning" | undefined,
): value is Readonly<Record<string, unknown>> {
  if (value === null || typeof value !== "object" || Array.isArray(value))
    return false;
  const finding = value as Readonly<Record<string, unknown>>;
  return (
    finding.domain === "compiler" &&
    typeof finding.producer === "string" &&
    typeof finding.kind === "string" &&
    (expectedSeverity !== undefined
      ? finding.severity === expectedSeverity
      : finding.severity === "error" || finding.severity === "warning") &&
    (finding.value === null ||
      typeof finding.value === "boolean" ||
      typeof finding.value === "string" ||
      typeof finding.value === "number" ||
      (Array.isArray(finding.value) && everyDense(finding.value, (one) => typeof one === "number"))) &&
    // An archived query holds relative findings only. The current use
    // supplies all paths, source locations and repeat ordinals.
    finding.path === "" &&
    finding.location === undefined &&
    typeof finding.reason === "string" &&
    typeof finding.expected === "string" &&
    typeof finding.fix === "string" &&
    Array.isArray(finding.segments) &&
    everyDense(finding.segments, isSegment) &&
    Array.isArray(finding.sources) &&
    finding.sources.length === 0 &&
    Array.isArray(finding.iterations) &&
    finding.iterations.length === 0 &&
    (finding.via === undefined ||
      (Array.isArray(finding.via) && everyDense(finding.via, isHop)))
  );
}
