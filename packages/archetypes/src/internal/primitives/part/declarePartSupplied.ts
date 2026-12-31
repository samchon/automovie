import type { IAutoMoviePartImport } from "@automovie/interface";

/** Add the import discriminant to one supplied-part declaration. */
export function declarePartSupplied(input: Omit<IAutoMoviePartImport, "type">): IAutoMoviePartImport {
  return { ...input, type: "import" };
}
