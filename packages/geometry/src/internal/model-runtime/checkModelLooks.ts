import type {
  AutoMovieModelMaterial,
  IAutoMovieModelSubstance,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import { UNSTATED_LOOK } from "../physical-material/UNSTATED_LOOK";
import { materialId } from "../physical-material/materialId";
import type { IModelInput } from "./IModelInput";
import type { ModelIssues } from "./ModelIssues";

/**
 * Warn of each colour and roughness that neither a part nor its material states. Parts
 * that lack one field in one material share a warning, which stands at the first of them
 * and names them all.
 */
export function checkModelLooks(
  input: IModelInput, made: (
    material: AutoMovieModelMaterial | undefined,
  ) => IAutoMovieModelSubstance | undefined,
  issues: ModelIssues,
): void {
  interface IRow {
    readonly field: keyof typeof UNSTATED_LOOK;
    readonly material: string | null;
    readonly segments: readonly (string | number)[];
    readonly names: string[];
  }
  const rows: IRow[] = [];
  for (const [i, part] of input.parts.entries()) {
    const ordinal: number = input.partIndices?.[i] ?? i;
    // A nested model answers for its own parts, a named material for its look, and a bound part for its own material.
    if (
      part.shape.type === "assembly" ||
      part.material !== undefined ||
      input.partBindings?.[ordinal] !== undefined
    )
      continue;
    const surface: AutoMovieModelMaterial | undefined = part.surface ??
      input.physics?.material;
    const look = made(surface)?.appearance;
    const material: string | null = surface === undefined
      ? null
      : materialId(surface);
    const at: readonly (string | number)[] = ["parts", ordinal];
    // An image shows its own colours.
    if (part.color === undefined && !part.texture && look?.color === undefined)
      add("color", material, at, part.id);
    if (part.roughness === undefined && look?.roughness === undefined)
      add("roughness", material, at, part.id);
  }
  for (const [i, line] of input.lines.entries())
    for (const field of ["color", "roughness"] as const)
      if (line[field] === undefined) add(field, null, ["lines", i], line.id);
  for (const { field, material, segments, names } of rows) {
    const value: string | number = UNSTATED_LOOK[field];
    issues.warnings.push({
      ...familyFinding("model.material", "unsupported" as const, segments, material,
        `No ${field} is stated ${material === null ? "" : `by the material ${material} or `}by ${names.join(", ")}. ` +
          `Drawn with ${value}, which is no measurement.`,
        `State the ${field} on the part or the line${material === null ? "" : `, or in the appearance of its material`}.`),
      severity: "warning",
    });
  }

  function add(
    field: IRow["field"],
    material: string | null,
    at: readonly (string | number)[],
    name: string,
  ): void {
    const row: IRow | undefined = rows.find(
      (r) => r.field === field && r.material === material,
    );
    if (row) row.names.push(name);
    else rows.push({ field, material, segments: [...at, field], names: [name] });
  }
}
