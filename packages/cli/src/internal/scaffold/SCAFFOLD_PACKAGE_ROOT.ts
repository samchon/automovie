import * as path from "node:path";

/** Directory containing the shipped scaffold and generated workspace settings. */
export const SCAFFOLD_PACKAGE_ROOT: string = path.resolve(
  __dirname,
  "../../..",
);
