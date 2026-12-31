/** Where a production keeps its files when `automovie.layout` says nothing. */
export const DEFAULT_LAYOUT = {
  media: "media",
  records: "docs/acceptance",
  subjects: "src/subjects.ts",
  checks: "src/executable/check.ts",
  assets: "src/assets.ts",
} as const;
