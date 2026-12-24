/** A manifest's `exports`: a path, conditions or subpaths, or null. */
export type ExportTarget = string | null | { readonly [key: string]: ExportTarget };
