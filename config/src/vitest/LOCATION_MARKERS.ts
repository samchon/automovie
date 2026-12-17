/**
 * The names a bundle holds where a source reads its own location. esbuild
 * writes them only for free names, never inside a string or for a parameter.
 */
export const LOCATION_MARKERS: Record<string, string> = {
  __dirname: "__automovieDirname",
  __filename: "__automovieFilename",
  "import.meta.dirname": "__automovieDirname",
  "import.meta.filename": "__automovieFilename",
  "import.meta.url": "__automovieUrl",
};
