import { AutoMovieGeometryPlainContentOperations as Plain, AutoMovieGeometryPicture } from "@automovie/geometry";

import { readDigest } from "../motion-archive/readDigest";
import type { IArchiveRow } from "./IArchiveRow";
import type { IRead } from "./IRead";

/** Read the object of `writeArchive`. Damaged or malformed bytes hold no rows. */
export function readArchive(bytes: Uint8Array): readonly IArchiveRow[] {
  if (bytes.length < 32) return [];
  const rows: Uint8Array = bytes.subarray(32);
  if (AutoMovieGeometryPicture.digestAutoMovieBytes(rows) !== readDigest(bytes, 0))
    return [];
  let decoded: unknown;
  try {
    decoded = Plain.decodePlainContent(rows);
  } catch {
    return [];
  }
  if (!Array.isArray(decoded) || !decoded.every(isArchiveRow)) return [];
  return decoded;
}

function isArchiveRow(value: unknown): value is IArchiveRow {
  if (value === null || typeof value !== "object" || Array.isArray(value))
    return false;
  const row = value as Readonly<Record<string, unknown>>;
  return (
    typeof row.name === "string" &&
    typeof row.version === "string" &&
    Array.isArray(row.reads) &&
    row.reads.every(isArchiveRead) &&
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
    read.path.every(isReadStep) &&
    (read.mode === "index" || read.mode === "presence" || read.mode === "value") &&
    (read.digest === undefined || typeof read.digest === "string")
  );
}

function isReadStep(value: unknown): boolean {
  if (typeof value === "string" || typeof value === "number") return true;
  if (value === null || typeof value !== "object" || Array.isArray(value))
    return false;
  return typeof (value as Readonly<Record<string, unknown>>).id === "string";
}
