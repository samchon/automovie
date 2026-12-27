import type {
  IAutoMovieRigLooseSheet,
  IAutoMovieRigMaterial,
} from "@automovie/interface";

/** The materials that some cloths and their pieces name, once each. */
export function clothMaterials(
  sheets: readonly IAutoMovieRigLooseSheet[],
): readonly IAutoMovieRigMaterial[] {
  const ids: ReadonlySet<string> = new Set(
    sheets.flatMap(({ material, panels = [] }) => [
      material,
      ...panels.flatMap((run) => run.material ?? []),
    ]),
  );
  return [...ids].map((id) => ({ id }));
}
