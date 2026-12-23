/** Where a production keeps its review catalog. */
export const CATALOG_FILES: Readonly<
  Record<"film" | "record" | "cases", string>
> = {
  film: "src/composition/films/catalog.ts",
  record: "docs/acceptance/catalog.md",
  cases: "src/composition/scenes/catalog/**/*.ts",
};
