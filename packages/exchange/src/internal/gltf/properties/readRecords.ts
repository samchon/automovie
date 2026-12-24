import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { takePart } from "../../fault/takePart";
import { object } from "./object";
import { optionalArray } from "./optionalArray";

/**
 * Reads an optional list of records.
 *
 * An entry that is no record is read as an empty one, so that every other keeps its
 * index.
 */
export function readRecords(
  value: unknown,
  path: string,
  findings: IAutoMovieGltfInspection.IFinding[],
): Record<string, unknown>[] {
  return takePart(
    findings,
    (): unknown[] => optionalArray(value, path),
    [],
    "It was read as empty.",
  ).map(
    (entry: unknown, index: number): Record<string, unknown> =>
      takePart(
        findings,
        (): Record<string, unknown> => object(entry, `${path}[${index}]`),
        {},
        "It was read as an empty one.",
      ),
  );
}
