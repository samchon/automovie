import type { IAutoMovieNumberTable } from "@automovie/interface";

import type { IReading } from "./IReading";
import { readTableRows } from "./readTableRows";

/**
 * Serialize an authored value deterministically regardless of JS property insertion order,
 * routing any nested number table through the per-reading row cache so getters run once.
 */
export function canonicalValue(reading: IReading, value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value))
    return `[${value.map((one: unknown): string => canonicalValue(reading, one)).join(",")}]`;
  const record = value as Readonly<Record<string, unknown>>;
  const isTable: boolean =
    record["type"] === "table" && "by" in record && "rows" in record;
  const keys: readonly string[] = Object.keys(record).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const parts: string[] = [];
  for (let i: number = 0; i < keys.length; ++i) {
    const key: string = keys[i]!;
    const entry: unknown = isTable && key === "rows"
      ? readTableRows(reading, value as IAutoMovieNumberTable).rows
      : record[key];
    if (entry === undefined) continue;
    parts.push(`${JSON.stringify(key)}:${canonicalValue(reading, entry)}`);
  }
  return `{${parts.join(",")}}`;
}
