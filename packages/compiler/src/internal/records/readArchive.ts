import {
  AutoMovieGeometryPicture,
  AutoMovieGeometryPlainContentOperations as Plain,
} from "@automovie/geometry";

import { readDigest } from "../motion-archive/readDigest";
import type { IArchiveRow } from "./IArchiveRow";
import type { IRead } from "./IRead";

/** Verify the whole envelope first. A malformed row need not discard unrelated entries. */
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
  if (!Array.isArray(decoded)) {
    onRefuse?.(`Refused stored archive of ${bytes.length} bytes: malformed archive row table.`);
    return [];
  }
  let accepted: IArchiveRow[] | undefined;
  for (let index: number = 0; index < decoded.length; ++index) {
    const row: unknown = decoded[index];
    if (Object.hasOwn(decoded, index) && isArchiveRow(row)) accepted?.push(row);
    else {
      accepted ??= decoded.slice(0, index) as IArchiveRow[];
      onRefuse?.(`Refused stored archive of ${bytes.length} bytes: malformed archive row table at index ${index}.`);
    }
  }
  return accepted ?? decoded as IArchiveRow[];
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
    (row.dependency === undefined ||
      (typeof row.dependency === "string" && /^sha256:[0-9a-f]{64}$/u.test(row.dependency))) &&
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
