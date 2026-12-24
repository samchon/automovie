import { AutoMovieGeometryPicture } from "@automovie/geometry";

import type { IAutoMovieCompilerStorage } from "../../session";
import { decode } from "../content";
import type { IRead } from "../records/IRead";
import type { ISavedAnswer } from "../records/ISavedAnswer";

/** Read the bytes of `pack`. Undefined when they are absent, damaged or those of another product. */
export function unpack(
  address: string,
  stored: IAutoMovieCompilerStorage.IStored | null,
): ReadonlyMap<string, ISavedAnswer> | undefined {
  if (!stored || stored.bytes.length !== stored.size || stored.size <= address.length) return undefined;
  const { bytes }: IAutoMovieCompilerStorage.IStored = stored;
  const payload: Uint8Array = bytes.subarray(address.length);
  const checksum: string = AutoMovieGeometryPicture.digestAutoMovieBytes(payload);
  for (let i: number = 0; i < checksum.length; ++i)
    if (bytes[i] !== checksum.charCodeAt(i)) return undefined;
  try {
    const content: unknown = decode(payload);
    if (!Array.isArray(content) || content.length !== 2 || content[0] !== address || !(content[1] instanceof Map))
      return undefined;
    const rows: ReadonlyMap<unknown, unknown> = content[1];
    return [...rows].every(([name, row]) => typeof name === "string" && isSaved(row))
      ? rows as ReadonlyMap<string, ISavedAnswer> : undefined;
  } catch {
    return undefined;
  }
}

function isSaved(row: unknown): row is ISavedAnswer {
  if (!row || typeof row !== "object") return false;
  const { answer, reads }: Partial<ISavedAnswer> = row;
  return !!answer && answer.success && "value" in answer && Array.isArray(reads) && reads.every(isRead);
}

function isRead(entry: unknown): entry is IRead {
  if (!entry || typeof entry !== "object") return false;
  const { collection, root, id, path, mode, digest }: Partial<IRead> = entry;
  return typeof collection === "string" && isName(root) && isName(id) && Array.isArray(path)
    && (mode === "index" || mode === "presence" || mode === "value") && isName(digest);
}

function isName(value: unknown): boolean {
  return value === undefined || typeof value === "string";
}
