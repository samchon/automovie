import {
  AutoMovieGeometryPicture,
  AutoMovieGeometryPlainContentOperations,
} from "@automovie/geometry";

import type { IAutoMovieCompilerJobRequest } from "../../session";
import { writeDigest } from "../motion-archive/writeDigest";
import type { IArchiveRow } from "./IArchiveRow";
import { createReadTable } from "./createReadTable";

/** Write answers as the object that goes into the storage of the host: 32 bytes with the digest of the rest, and the rows. */
export function writeArchive(
  rows: readonly IArchiveRow[],
  trial?: IAutoMovieCompilerJobRequest.ITrial,
): Uint8Array {
  // Only include reads of the rows being published. A previous generation
  // can have additional rows or a different order of first observation.
  const table: ReturnType<typeof createReadTable> = createReadTable();
  const indexed = rows.map(({ reads, ...row }) => {
    trial?.debit("dependencies", 1 + reads.length);
    trial?.debit("traversed", row.answer.byteLength);
    trial?.checkpoint?.("indexing archive reads");
    return { ...row, reads: reads.map(table.index) };
  });
  const encoded: Uint8Array = AutoMovieGeometryPlainContentOperations.encodePlainContent({
    format: 2, reads: table.reads, rows: indexed,
  }, undefined, undefined, trial).bytes;
  const size: number = 32 + encoded.length;
  trial?.checkpoint?.("writing an archive", size);
  const release = trial?.hold(encoded.buffer);
  let drop: (() => void) | undefined;
  try {
    trial?.debit("operations", 2 * encoded.length);
    trial?.debit("traversed", 2 * encoded.length);
    trial?.checkpoint?.("hashing an archive", size);
    drop = trial?.reserve(size);
    const bytes: Uint8Array = new Uint8Array(size);
    writeDigest(bytes, 0, AutoMovieGeometryPicture.digestAutoMovieBytes(encoded));
    bytes.set(encoded, 32);
    return bytes;
  } finally {
    drop?.();
    release?.();
  }
}
