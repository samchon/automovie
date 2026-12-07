import type { IAutoMovieSolidMesh } from "@automovie/interface";

/**
 * Refuse a plan by name, through `onFailure` when given, else by throwing.
 *
 * A named refusal differs from arbitrary callback exceptions.
 */
export function solidMeshRefuse(
  input: IAutoMovieSolidMesh.IFace,
  detail: string,
): IAutoMovieSolidMesh.IOpen[] {
  if (input.onFailure === undefined)
    throw new Error(`${input.surface.name}: ${detail}`);
  input.onFailure(detail);
  return [];
}
