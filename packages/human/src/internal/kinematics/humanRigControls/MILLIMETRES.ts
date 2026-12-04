import type { CompiledChannel } from "./CompiledChannel";
import { CATALOGUE } from "./CATALOGUE";

/*
 * Exact jaw entries use their table's millimetre unit and remain disjoint from angles.
 */
export const MILLIMETRES: ReadonlyMap<string, CompiledChannel> = new Map(
  CATALOGUE.filter((row: CompiledChannel): boolean =>
    row.path.startsWith("head.jaw."),
  ).map((row: CompiledChannel): [string, CompiledChannel] => [row.path, row]),
);
