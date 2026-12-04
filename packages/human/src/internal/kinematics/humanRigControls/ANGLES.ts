import type { CompiledChannel } from "./CompiledChannel";
import { CATALOGUE } from "./CATALOGUE";

/*
 * Exact expanded angular entries; jaw millimetres remain outside degree admission.
 */
export const ANGLES: ReadonlyMap<string, CompiledChannel> = new Map(
  CATALOGUE.filter(
    (row: CompiledChannel): boolean => !row.path.startsWith("head.jaw."),
  ).map((row: CompiledChannel): [string, CompiledChannel] => [row.path, row]),
);
