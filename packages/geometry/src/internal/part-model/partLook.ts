import type {
  IAutoMovieMaterial,
  IAutoMovieModelElement,
  IAutoMovieModelSubstance,
} from "@automovie/interface";

import type { ModelIssues } from "../model-runtime/ModelIssues";
import { modelMaterial } from "../model-runtime/modelMaterial";
import { materialRecord } from "../physical-material/materialRecord";

/**
 * How a part is drawn, or `null` where neither a look nor a matter is stated for it. What
 * it leaves out comes from its matter, and `unstated` lists what that leaves out too.
 *
 * The id follows from what is stated, so parts of one look share one material and parts of
 * one matter in two colours do not.
 */
export function partLook(
  { shape, material: surface, color, opacity, roughness }: Pick<
    IAutoMovieModelElement,
    "shape" | "material" | "color" | "opacity" | "roughness"
  >,
  issues: ModelIssues,
  path: readonly (string | number)[],
): {
  readonly material: IAutoMovieMaterial | null;
  readonly unstated: readonly ("color" | "roughness")[];
} {
  const look: IAutoMovieModelSubstance.IAppearance | undefined = surface === undefined
    ? undefined
    : materialRecord(surface).appearance;
  const unstated = (["color", "roughness"] as const).filter((field) =>
    (field === "color" ? color : roughness) === undefined && look?.[field] === undefined);
  const plain: boolean = color === undefined && opacity === undefined &&
    roughness === undefined;
  if (plain && surface === undefined) return { material: null, unstated };
  const id: string = plain
    ? surface!
    : JSON.stringify([surface ?? null, color ?? null, opacity ?? null, roughness ?? null]);
  const made: IAutoMovieMaterial[] = [];
  modelMaterial(
    { id, shape, color, opacity, roughness },
    made,
    { materialIds: new Set(), imageIds: new Set(), stated: new Set() },
    issues,
    path,
    look,
  );
  return { material: { ...made[0]!, name: surface ?? id }, unstated };
}
