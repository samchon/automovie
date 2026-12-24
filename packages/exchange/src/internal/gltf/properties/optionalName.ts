import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";

/** Reads an optional glTF `name`. An empty one, or one that is no string, names nothing. */
export function optionalName(
  value: unknown,
  path: string,
  findings: IAutoMovieGltfInspection.IFinding[],
): string | null {
  if (typeof value === "string") return value.length === 0 ? null : value;
  if (value !== undefined)
    findings.push({
      path: `${path}.name`,
      reason: "It is no string, so the part was read without a name.",
    });
  return null;
}
