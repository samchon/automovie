import {
  AutoMovieGeometryPicture,
  AutoMovieGeometryPlainContentOperations as Plain,
} from "@automovie/geometry";

import { readDigest } from "../motion-archive/readDigest";
import type { IArchiveRow } from "./IArchiveRow";
import type { IRead } from "./IRead";

/** Read the object of `writeArchive`. Damaged or malformed bytes hold no rows and report why when `onRefuse` is given. */
export function readArchive(
  bytes: Uint8Array,
  onRefuse?: (reason: string) => void,
): readonly IArchiveRow[] {
  if (bytes.length < 32) {
    onRefuse?.(`Refused stored archive of ${bytes.length} bytes: shorter than the 32-byte digest header.`);
    return [];
  }
  const rows: Uint8Array = bytes.subarray(32);
  if (
    AutoMovieGeometryPicture.digestAutoMovieBytes(rows) !==
    readDigest(bytes, 0)
  ) {
    onRefuse?.(`Refused stored archive of ${bytes.length} bytes: checksum mismatch.`);
    return [];
  }
  let decoded: unknown;
  try {
    decoded = Plain.decodePlainContent(rows);
  } catch (error) {
    onRefuse?.(`Refused stored archive of ${bytes.length} bytes: ${String(error)}.`);
    return [];
  }
  if (!Array.isArray(decoded) || !everyDense(decoded, isArchiveRow)) {
    onRefuse?.(`Refused stored archive of ${bytes.length} bytes: malformed archive row table.`);
    return [];
  }
  return decoded;
}

function everyDense<T>(
  items: readonly unknown[],
  predicate: (item: unknown) => item is T,
): items is readonly T[] {
  for (let i: number = 0; i < items.length; ++i)
    if (!Object.hasOwn(items, i) || !predicate(items[i])) return false;
  return true;
}

function isArchiveRow(value: unknown): value is IArchiveRow {
  if (value === null || typeof value !== "object" || Array.isArray(value))
    return false;
  const row = value as Readonly<Record<string, unknown>>;
  return (
    typeof row.name === "string" &&
    typeof row.version === "string" &&
    Array.isArray(row.reads) &&
    everyDense(row.reads, isArchiveRead) &&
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
    (read.mode === "index" ||
      read.mode === "presence" ||
      read.mode === "value") &&
    (read.digest === undefined || typeof read.digest === "string")
  );
}

function isReadStep(value: unknown): value is IRead["path"][number] {
  if (typeof value === "string" || typeof value === "number") return true;
  if (value === null || typeof value !== "object" || Array.isArray(value))
    return false;
  return typeof (value as Readonly<Record<string, unknown>>).id === "string";
}
