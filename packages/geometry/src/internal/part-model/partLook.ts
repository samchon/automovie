import type {
  IAutoMovieColor,
  IAutoMovieMaterial,
  IAutoMovieModelElement,
  IAutoMovieModelSubstance,
} from "@automovie/interface";

import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";
import { validateColor } from "../validation-diagnostics/validateColor";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { modelMaterial } from "../model-runtime/modelMaterial";
import { materialRecord } from "../physical-material/materialRecord";

/**
 * How a part is drawn, or `null` where neither a look nor a matter is stated for it. What
 * it leaves out comes from its matter, and `unstated` lists what that leaves out too. An
 * element may be given whole. Its shape does not enter.
 *
 * The id follows from what is stated, so parts of one look share one material and parts of
 * one matter in two colours, emissive radiance, or decal coats do not.
 */
export function partLook(
  {
    material,
    substance,
    metallic,
    color,
    baseColor,
    opacity,
    roughness,
    emissive,
    decal,
  }: Pick<
    IAutoMovieModelElement,
    "material" | "color" | "opacity" | "roughness"
  > & Partial<Pick<IAutoMovieModelElement, "shape">> & {
    readonly substance?: IAutoMovieModelSubstance;
    readonly metallic?: number;
    readonly baseColor?: IAutoMovieColor;
    readonly emissive?: IAutoMovieColor;
    readonly decal?: true;
  },
  issues: ModelIssues,
  path: readonly (string | number)[],
): {
  readonly material: IAutoMovieMaterial | null;
  readonly unstated: readonly ("color" | "roughness")[];
} {
  const surface = substance?.id ?? material;
  if (substance && material !== undefined && material !== substance.id)
    issues.tell(
      "model.assembly", "conflict", [...path, "material"],
      `The material must name the inline substance "${substance.id}".`, material,
    );
  const look = substance?.appearance ??
    (surface === undefined ? undefined : materialRecord(surface).appearance);
  if (baseColor) {
    const collector = new AutoMovieGeometryViolationCollector();
    validateColor(baseColor, "baseColor", collector);
    for (const { path: field, expected } of collector.items)
      issues.tell("model.assembly", "range", [...path, ...field.split(".")], expected);
    if (collector.items.length) baseColor = undefined;
  }
  const unstated = (["color", "roughness"] as const).filter(
    (field) =>
      (field === "color" ? baseColor ?? color : roughness) === undefined &&
      look?.[field] === undefined,
  );
  let resolvedEmissive: IAutoMovieColor | null = null;
  if (emissive !== undefined) {
    const valid: boolean =
      emissive.r >= 0 &&
      emissive.r !== Infinity &&
      emissive.g >= 0 &&
      emissive.g !== Infinity &&
      emissive.b >= 0 &&
      emissive.b !== Infinity &&
      (emissive.a === null || (emissive.a >= 0 && emissive.a <= 1));
    if (valid) {
      resolvedEmissive = emissive;
    } else {
      issues.tell(
        "model.assembly",
        "range",
        [...path, "emissive"],
        `Invalid emissive color components on part.`,
        emissive.hex ?? null,
      );
    }
  }
  const plain: boolean =
    baseColor === undefined &&
    color === undefined &&
    opacity === undefined &&
    roughness === undefined &&
    metallic === undefined &&
    substance?.appearance === undefined &&
    resolvedEmissive === null &&
    decal !== true;
  if (plain && surface === undefined) return { material: null, unstated };
  const id: string = plain
    ? surface!
    : JSON.stringify([
        surface ?? null,
        baseColor
          ? [baseColor.r, baseColor.g, baseColor.b, baseColor.a, baseColor.hex]
          : color ?? substance?.appearance?.color ?? null,
        opacity ?? null,
        roughness ?? substance?.appearance?.roughness ?? null,
        resolvedEmissive === null
          ? null
          : [resolvedEmissive.r, resolvedEmissive.g, resolvedEmissive.b, resolvedEmissive.a, resolvedEmissive.hex],
        decal === true,
        ...((metallic ?? substance?.appearance?.metallic) === undefined
          ? [] : [metallic ?? substance?.appearance?.metallic]),
      ]);
  const made: IAutoMovieMaterial[] = [];
  modelMaterial(
    { id, color: baseColor ? undefined : color, opacity, roughness, metallic },
    made,
    { materialIds: new Set(), imageIds: new Set(), stated: new Set() },
    issues,
    path,
    look,
  );
  return {
    material: {
      ...made[0]!,
      name: surface ?? id,
      ...(baseColor && { baseColor }),
      emissive: resolvedEmissive,
      ...(decal === true ? { decal: true as const } : {}),
    },
    unstated,
  };
}
