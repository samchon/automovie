import * as path from "node:path";
import { pathToFileURL } from "node:url";

import type { ILocationMarker } from "./ILocationMarker";

const FILENAME: ILocationMarker = {
  marker: "__automovieFilename",
  value: (file: string): string => file,
};
const DIRNAME: ILocationMarker = {
  marker: "__automovieDirname",
  value: (file: string): string => path.dirname(file),
};
const URL: ILocationMarker = {
  marker: "__automovieUrl",
  value: (file: string): string => pathToFileURL(file).href,
};

/**
 * Every name by which a source reads its own location. A bundle holds the
 * marker in its place until the source is written again with the value. esbuild
 * replaces only free names, never inside a string or for a parameter.
 */
export const LOCATION_MARKERS: Readonly<Record<string, ILocationMarker>> = {
  __dirname: DIRNAME,
  __filename: FILENAME,
  "import.meta.dirname": DIRNAME,
  "import.meta.filename": FILENAME,
  "import.meta.url": URL,
};
