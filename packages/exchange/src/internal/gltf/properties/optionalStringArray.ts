import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { ImportFault } from "../../fault/ImportFault";
import { takePart } from "../../fault/takePart";
import { optionalArray } from "./optionalArray";

/** Reads an omitted list of names and leaves out any entry that names nothing. */
export function optionalStringArray(
  value: unknown,
  path: string,
  findings: IAutoMovieGltfInspection.IFinding[],
): string[] {
  return takePart(
    findings,
    (): unknown[] => optionalArray(value, path),
    [],
    "It was read as empty.",
  ).flatMap((entry: unknown, index: number): string[] =>
    takePart(
      findings,
      (): string[] => {
        if (typeof entry !== "string" || entry.trim().length === 0)
          throw new ImportFault(`${path}[${index}]`, "It names nothing.");
        return [entry];
      },
      [],
      "It was left out.",
    ),
  );
}
