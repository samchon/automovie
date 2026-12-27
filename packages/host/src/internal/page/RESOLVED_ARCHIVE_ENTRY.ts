import * as path from "node:path";

/** The entry that lets the compiler write the archive of a resolved input. */
export const RESOLVED_ARCHIVE_ENTRY: string = path.join(
  __dirname,
  "prepareArchive",
);
