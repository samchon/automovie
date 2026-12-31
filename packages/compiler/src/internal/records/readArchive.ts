import {
  AutoMovieGeometryPicture,
  AutoMovieGeometryPlainContentOperations,
} from "@automovie/geometry";

import type { IAutoMovieCompilerJobRequest } from "../../session";
import { readDigest } from "../motion-archive/readDigest";
import type { IArchiveRow } from "./IArchiveRow";
import type { IRead } from "./IRead";

/** Verify the whole envelope first. A malformed row need not discard unrelated entries. */
export function readArchive(
  bytes: Uint8Array,
  onRefuse?: (reason: string) => void,
  trial?: IAutoMovieCompilerJobRequest.ITrial,
): readonly IArchiveRow[] {
  if (bytes.length < 32) {
    onRefuse?.(`Refused stored archive of ${bytes.length} bytes: shorter than the 32-byte digest header.`);
    return [];
  }
  const rows: Uint8Array = bytes.subarray(32);
  trial?.debit("operations", rows.byteLength);
  if (
    AutoMovieGeometryPicture.digestAutoMovieBytes(rows) !==
    readDigest(bytes, 0)
  ) {
    onRefuse?.(`Refused stored archive of ${bytes.length} bytes: checksum mismatch.`);
    return [];
  }
  let decoded: unknown;
  try {
    trial?.debit("traversed", rows.byteLength);
    decoded = AutoMovieGeometryPlainContentOperations.decodePlainContent(rows);
  } catch (error) {
    onRefuse?.(`Refused stored archive of ${bytes.length} bytes: ${String(error)}.`);
    return [];
  }
  if (decoded === null || typeof decoded !== "object" ||
      !("format" in decoded) || decoded.format !== 2 ||
      !("reads" in decoded) || !Array.isArray(decoded.reads) ||
      !("rows" in decoded) || !Array.isArray(decoded.rows)) {
    onRefuse?.(`Refused stored archive of ${bytes.length} bytes: malformed archive row table.`);
    return [];
  }
  // Never compact the read table after a refusal. Every row referencing
  // that slot must miss, and unrelated ordinals must keep their meaning.
  const reads: Map<number, IRead> = new Map();
  const table: readonly unknown[] = decoded.reads;
  const entries: readonly unknown[] = decoded.rows;
  let slots: number = 0;
  for (const key of Object.keys(table)) {
    trial?.debit("dependencies");
    const index: number = Number(key);
    if (Number.isSafeInteger(index) && String(index) === key && index >= 0 && index < table.length) {
      ++slots;
      const read: unknown = table[index];
      if (isArchiveRead(read)) {
        reads.set(index, read);
        continue;
      }
    }
    onRefuse?.(`Refused malformed stored declaration read at ${key}.`);
  }
  if (slots !== table.length)
    onRefuse?.(`Stored archive contains ${table.length - slots} missing declaration reads.`);
  const accepted: IArchiveRow[] = [];
  let visited: number = 0;
  for (const key of Object.keys(entries)) {
    trial?.debit("dependencies");
    const index: number = Number(key);
    const row: unknown = entries[index];
    if (Number.isSafeInteger(index) && String(index) === key && index >= 0 && index < entries.length) {
      ++visited;
      if (isArchiveRow(row, reads, trial)) {
        trial?.debit("dependencies", row.reads.length);
        accepted.push({ ...row, reads: row.reads.map((ordinal) => reads.get(ordinal)!) });
        continue;
      }
    }
    onRefuse?.(`Refused stored archive of ${bytes.length} bytes: malformed archive row table at index ${key}.`);
  }
  if (visited !== entries.length) onRefuse?.("Stored archive contains missing answer rows.");
  return accepted;
}

function everyDense<T>(
  items: readonly unknown[],
  predicate: (item: unknown) => item is T,
): items is readonly T[] {
  for (let i: number = 0; i < items.length; ++i)
    if (!Object.hasOwn(items, i) || !predicate(items[i])) return false;
  return true;
}

function isArchiveRow(
  value: unknown,
  table: ReadonlyMap<number, IRead>,
  trial?: IAutoMovieCompilerJobRequest.ITrial,
): value is Omit<IArchiveRow, "reads"> & { readonly reads: readonly number[] } {
  if (value === null || typeof value !== "object" || Array.isArray(value))
    return false;
  const row = value as Readonly<Record<string, unknown>>;
  return (
    typeof row.name === "string" &&
    typeof row.version === "string" &&
    (row.dependency === undefined ||
      (typeof row.dependency === "string" && /^sha256:[0-9a-f]{64}$/u.test(row.dependency))) &&
    Array.isArray(row.reads) &&
    everyDense(row.reads, (id): id is number => {
      trial?.debit("dependencies");
      return typeof id === "number" && Number.isSafeInteger(id) && id >= 0 && table.has(id);
    }) &&
    row.answer instanceof Uint8Array
  );
}

function isArchiveRead(value: unknown): value is IRead {
  if (value === null || typeof value !== "object" || Array.isArray(value))
    return false;
  const read = value as Readonly<Record<string, unknown>>;
  return (
    typeof read.collection === "string" &&
    (read.root === undefined || typeof read.root === "string") &&
    (read.id === undefined || typeof read.id === "string") &&
    Array.isArray(read.path) &&
    everyDense(read.path, isReadStep) &&
    (read.path.length === 0 || typeof read.path[0] === "string") &&
    (read.mode === "index"
      ? read.id === undefined && read.path.length === 0 && isDigest(read.digest)
      : read.id !== undefined && read.root !== undefined &&
        (read.mode === "presence"
          ? read.digest === undefined || read.digest === "present"
          : read.mode === "value" && isDigest(read.digest)))
  );
}

function isDigest(value: unknown): boolean {
  return typeof value === "string" && /^sha256:[0-9a-f]{64}$/u.test(value);
}

function isReadStep(value: unknown): value is IRead["path"][number] {
  if (typeof value === "string" || typeof value === "number") return true;
  if (value === null || typeof value !== "object" || Array.isArray(value))
    return false;
  return typeof (value as Readonly<Record<string, unknown>>).id === "string";
}
